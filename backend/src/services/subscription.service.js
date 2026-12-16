import Subscription from "../models/Subscription.model.js";
import PlanConfig from "../models/PlanConfig.model.js";
import User from "../models/User.model.js";
import Role from "../models/Role.model.js";
import Machine from "../models/Machine.model.js";
import CustomerOrder from "../models/CustomerOrder.model.js";
import RawMaterial from "../models/RawMaterial.model.js";
import { ENTERPRISE_PLANS } from "../constants/plans.js";
import { writeAudit } from "../utils/auditLogger.js";
import { emitAlert } from "../utils/alertEngine.js";
import ApiError from "../utils/ApiError.js";

export async function ensurePlanConfigs() {
  const count = await PlanConfig.countDocuments();
  if (count === 0) {
    await PlanConfig.insertMany(
      ENTERPRISE_PLANS.map((p, idx) => ({
        ...p,
        sortOrder: idx + 1,
      }))
    );
  }
  return PlanConfig.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
}

export async function getPlanByCode(planCode) {
  const plans = await ensurePlanConfigs();
  const code = String(planCode || "STARTER").toUpperCase();
  return plans.find((p) => p.code === code) || plans[0];
}

export async function countNonProviderActiveUsers() {
  const providerRoles = await Role.find({ name: /^super\s*admin$/i }).select("_id").lean();
  const providerRoleIds = providerRoles.map((r) => r._id);
  return User.countDocuments({
    isDeleted: false,
    isActive: true,
    ...(providerRoleIds.length > 0 ? { role: { $nin: providerRoleIds } } : {}),
  });
}

export async function resolveEffectivePlan(subDoc) {
  const plan = await getPlanByCode(subDoc?.planCode || "STARTER");
  const enabledOverrides = Array.isArray(subDoc?.enabledModuleOverrides)
    ? subDoc.enabledModuleOverrides
    : [];
  const disabledSet = new Set(
    Array.isArray(subDoc?.disabledModuleOverrides)
      ? subDoc.disabledModuleOverrides
      : []
  );

  // Core governance modules so Client Owner can always manage their subscription & account
  const alwaysCore = ["dashboard", "subscription"];

  const allowedSet = new Set([
    ...(plan.allowedModules || []),
    ...enabledOverrides,
    ...alwaysCore,
  ]);

  for (const mod of disabledSet) {
    if (!alwaysCore.includes(mod)) {
      allowedSet.delete(mod);
    }
  }

  const customLimits = subDoc?.customLimits || {};
  const effectiveLimits = {
    maxUsers: customLimits.maxUsers ?? plan.limits.maxUsers,
    maxMachines: customLimits.maxMachines ?? plan.limits.maxMachines,
    maxMonthlyOrders: customLimits.maxMonthlyOrders ?? plan.limits.maxMonthlyOrders,
    maxRawMaterials: customLimits.maxRawMaterials ?? plan.limits.maxRawMaterials,
    storageMb: plan.limits.storageMb,
  };

  const isExpired =
    subDoc?.status === "EXPIRED" ||
    subDoc?.status === "SUSPENDED" ||
    (subDoc?.currentPeriodEnd && new Date(subDoc.currentPeriodEnd) < new Date());

  return {
    _id: subDoc?._id,
    tenantKey: subDoc?.tenantKey || "HMQ_PRIMARY_TENANT",
    isPrimary: subDoc?.isPrimary !== false,
    clientCode: subDoc?.clientCode || "CLT-001",
    organizationName: subDoc?.organizationName || "HMQ Shoes Venture Pvt. Ltd.",
    contactPerson: subDoc?.contactPerson || "Factory Owner",
    contactEmail: subDoc?.contactEmail || "admin@hmqshoes.com",
    contactPhone: subDoc?.contactPhone || "",
    city: subDoc?.city || "",
    planCode: plan.code,
    planName: plan.name,
    tagline: plan.tagline,
    badge: plan.badge,
    status: isExpired ? (subDoc?.status === "SUSPENDED" ? "SUSPENDED" : "EXPIRED") : subDoc?.status || "TRIAL",
    suspensionReason: subDoc?.suspensionReason || "",
    isExpired,
    billingCycle: subDoc?.billingCycle || "monthly",
    monthlyPrice: plan.monthlyPrice,
    yearlyPrice: plan.yearlyPrice,
    currency: plan.currency || "INR",
    currentPeriodStart: subDoc?.currentPeriodStart || new Date(),
    currentPeriodEnd:
      subDoc?.currentPeriodEnd || new Date(Date.now() + 7 * 86400000),
    autoRenew: subDoc?.autoRenew !== false,
    allowedModules: Array.from(allowedSet),
    enabledModuleOverrides: enabledOverrides,
    disabledModuleOverrides: Array.from(disabledSet),
    limits: effectiveLimits,
    features: plan.features || {},
    providerPaymentConfig: subDoc?.providerPaymentConfig || {
      providerName: "Techezy Hub",
      upiId: "7452828495@ptyes",
      upiPayeeName: "Techezy Hub",
      qrImageUrl: "",
      supportPhone: "+91-7452828495",
      supportEmail: "kunalkuswah7480@gmail.com",
      paymentInstructions: "Scan UPI QR or pay to UPI ID and submit your 12-digit UTR number.",
    },
    paymentRequests: subDoc?.paymentRequests || [],
    billingHistory: subDoc?.billingHistory || [],
  };
}

export async function ensureSubscription() {
  await ensurePlanConfigs();
  let sub = await Subscription.findOne({ tenantKey: "HMQ_PRIMARY_TENANT" });
  if (!sub) {
    sub = await Subscription.create({
      tenantKey: "HMQ_PRIMARY_TENANT",
      isPrimary: true,
      clientCode: "CLT-001",
      organizationName: "HMQ Shoes Venture Pvt. Ltd.",
      contactPerson: "HMQ Owner Admin",
      contactEmail: "admin@hmqshoes.com",
      planCode: "STARTER",
      status: "TRIAL",
      billingCycle: "monthly",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 7 * 86400000),
      billingHistory: [],
      paymentRequests: [],
    });
  }
  return sub;
}

export async function getSubscriptionOverview() {
  const sub = await ensureSubscription();
  const resolved = await resolveEffectivePlan(sub);
  const plans = await ensurePlanConfigs();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [activeUsers, activeMachines, monthlyOrders, rawMaterials] =
    await Promise.all([
      countNonProviderActiveUsers(),
      Machine.countDocuments({ isDeleted: false }),
      CustomerOrder.countDocuments({
        isDeleted: false,
        createdAt: { $gte: monthStart },
      }),
      RawMaterial.countDocuments({ isDeleted: false }),
    ]);

  return {
    subscription: resolved,
    plans,
    usage: {
      users: {
        used: activeUsers,
        limit: resolved.limits.maxUsers,
        pct: Math.min(100, Math.round((activeUsers / Math.max(1, resolved.limits.maxUsers)) * 100)),
      },
      machines: {
        used: activeMachines,
        limit: resolved.limits.maxMachines,
        pct: Math.min(100, Math.round((activeMachines / Math.max(1, resolved.limits.maxMachines)) * 100)),
      },
      monthlyOrders: {
        used: monthlyOrders,
        limit: resolved.limits.maxMonthlyOrders,
        pct: Math.min(100, Math.round((monthlyOrders / Math.max(1, resolved.limits.maxMonthlyOrders)) * 100)),
      },
      rawMaterials: {
        used: rawMaterials,
        limit: resolved.limits.maxRawMaterials,
        pct: Math.min(100, Math.round((rawMaterials / Math.max(1, resolved.limits.maxRawMaterials)) * 100)),
      },
    },
  };
}

/**
 * CLIENT ACTION: Submit a UPI QR Payment / Plan Upgrade Verification Request
 */
export async function submitPaymentRequest(body, req) {
  const { requestedPlanCode, billingCycle = "yearly", utrNumber, payerName = "", remarks = "" } = body;
  if (!utrNumber || String(utrNumber).trim().length < 6) {
    throw new ApiError(400, "Valid UPI UTR / Transaction Reference Number is required");
  }
  const plan = await getPlanByCode(requestedPlanCode);
  if (!plan) throw new ApiError(400, "Invalid plan selected");

  const cycle = billingCycle === "monthly" ? "monthly" : "yearly";
  const amount = cycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

  const sub = await ensureSubscription();
  const reqNum = `PAY-${new Date().getFullYear()}-${String(sub.paymentRequests.length + 1).padStart(4, "0")}`;

  sub.paymentRequests.unshift({
    requestNumber: reqNum,
    requestedPlanCode: plan.code,
    requestedPlanName: plan.name,
    billingCycle: cycle,
    amount,
    utrNumber: String(utrNumber).trim(),
    payerName: String(payerName).trim(),
    remarks: String(remarks).trim(),
    requestedByEmail: req.user?.email || "",
    requestedByName: req.user?.fullName || "",
    status: "PENDING",
  });

  await sub.save();

  await writeAudit({
    req,
    module: "subscription",
    entityType: "PaymentRequest",
    entityId: sub._id,
    action: "SUBMIT",
    newValues: { requestNumber: reqNum, planCode: plan.code, utrNumber, amount },
  });

  await emitAlert({
    type: "PAYMENT_VERIFICATION_PENDING",
    severity: "warning",
    title: `UPI Payment Submitted: ${reqNum} (₹${amount.toLocaleString("en-IN")})`,
    message: `${sub.organizationName} submitted UTR "${utrNumber}" for ${plan.name} (${cycle}). Verify & activate in Provider Console.`,
    route: "/provider-console",
    entityType: "Subscription",
    entityId: sub._id,
    targetRoles: ["Super Admin"],
  });

  return getSubscriptionOverview();
}

/**
 * SAAS PROVIDER (SUPER ADMIN) ACTION: List all Client Tenants, Editable Plans & Pending Payment Approvals
 */
export async function listAllTenantsForProvider() {
  await ensureSubscription();
  const plans = await ensurePlanConfigs();
  const tenants = await Subscription.find().sort({ isPrimary: -1, createdAt: -1 }).lean();
  const overview = await getSubscriptionOverview();

  const enriched = await Promise.all(
    tenants.map(async (t) => {
      const resolved = await resolveEffectivePlan(t);
      return {
        ...resolved,
        usage: t.isPrimary ? overview.usage : null,
      };
    })
  );

  const pendingPayments = enriched.flatMap((t) =>
    (t.paymentRequests || [])
      .filter((pr) => pr.status === "PENDING")
      .map((pr) => ({
        ...pr,
        tenantId: t._id,
        tenantKey: t.tenantKey,
        clientCode: t.clientCode,
        organizationName: t.organizationName,
      }))
  );

  return {
    tenants: enriched,
    pendingPayments,
    plans,
  };
}

/**
 * SAAS PROVIDER (SUPER ADMIN) ACTION: Edit Plan Tier Definitions (Prices, Limits, Allowed Modules, Features)
 */
export async function updatePlanTemplate(planCode, body, req) {
  await ensurePlanConfigs();
  const code = String(planCode || "").toUpperCase();
  const plan = await PlanConfig.findOne({ code });
  if (!plan) throw new ApiError(404, `Plan template ${code} not found`);

  if (body.name !== undefined && body.name.trim()) plan.name = body.name.trim();
  if (body.tagline !== undefined) plan.tagline = body.tagline.trim();
  if (body.badge !== undefined) plan.badge = body.badge.trim();
  if (body.monthlyPrice !== undefined) plan.monthlyPrice = Math.max(0, Number(body.monthlyPrice));
  if (body.yearlyPrice !== undefined) plan.yearlyPrice = Math.max(0, Number(body.yearlyPrice));
  if (body.isPopular !== undefined) plan.isPopular = Boolean(body.isPopular);

  if (body.limits && typeof body.limits === "object") {
    plan.limits = {
      maxUsers: Number(body.limits.maxUsers ?? plan.limits.maxUsers),
      maxMachines: Number(body.limits.maxMachines ?? plan.limits.maxMachines),
      maxMonthlyOrders: Number(body.limits.maxMonthlyOrders ?? plan.limits.maxMonthlyOrders),
      maxRawMaterials: Number(body.limits.maxRawMaterials ?? plan.limits.maxRawMaterials),
      storageMb: Number(body.limits.storageMb ?? plan.limits.storageMb),
    };
  }

  if (Array.isArray(body.allowedModules)) {
    plan.allowedModules = Array.from(new Set([...body.allowedModules, "dashboard", "subscription"]));
  }

  if (body.features && typeof body.features === "object") {
    plan.features = {
      ...plan.features?.toObject?.(),
      ...body.features,
    };
  }

  plan.updatedBy = req.user?._id || null;
  await plan.save();

  await writeAudit({
    req,
    module: "saas-provider",
    entityType: "PlanConfig",
    entityId: plan._id,
    action: "UPDATE",
    newValues: { code: plan.code, monthlyPrice: plan.monthlyPrice, yearlyPrice: plan.yearlyPrice, limits: plan.limits },
  });

  return listAllTenantsForProvider();
}

/**
 * SAAS PROVIDER (SUPER ADMIN) ACTION: Register a New Client Tenant License Record
 */
export async function createClientTenant(body, req) {
  const {
    organizationName,
    contactPerson = "",
    contactEmail = "",
    contactPhone = "",
    city = "",
    planCode = "STARTER",
    billingCycle = "yearly",
    validityDays = 365,
  } = body;

  if (!organizationName?.trim()) {
    throw new ApiError(400, "Client organization name is required");
  }
  const plan = await getPlanByCode(planCode);
  const count = await Subscription.countDocuments();
  const clientCode = `CLT-${String(count + 1).padStart(3, "0")}`;
  const tenantKey = `TENANT_${Date.now()}`;
  const cycle = billingCycle === "monthly" ? "monthly" : "yearly";
  const amount = cycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

  const created = await Subscription.create({
    tenantKey,
    isPrimary: false,
    clientCode,
    organizationName: organizationName.trim(),
    contactPerson: contactPerson.trim(),
    contactEmail: contactEmail.trim().toLowerCase(),
    contactPhone: contactPhone.trim(),
    city: city.trim(),
    planCode: plan.code,
    status: "ACTIVE",
    billingCycle: cycle,
    currentPeriodStart: new Date(),
    currentPeriodEnd: new Date(Date.now() + Number(validityDays || 365) * 86400000),
    billingHistory: [
      {
        invoiceNumber: `INV-${clientCode}-0001`,
        planCode: plan.code,
        planName: plan.name,
        billingCycle: cycle,
        amount,
        currency: "INR",
        utrNumber: "ONBOARDING",
        paymentMode: "Provider Manual Activation",
        status: "PAID",
        paidAt: new Date(),
        notes: `Initial ${plan.name} license issued by Provider`,
      },
    ],
    updatedBy: req.user?._id || null,
  });

  await writeAudit({
    req,
    module: "saas-provider",
    entityType: "Subscription",
    entityId: created._id,
    action: "CREATE",
    newValues: { clientCode, organizationName, planCode: plan.code },
  });

  return listAllTenantsForProvider();
}

/**
 * SAAS PROVIDER (SUPER ADMIN) ACTION: Approve / Reject Client UPI QR Payment Request
 */
export async function reviewPaymentRequest(tenantId, requestId, { decision, reviewedNote = "", validityDays }, req) {
  const sub = tenantId
    ? await Subscription.findById(tenantId)
    : await ensureSubscription();
  if (!sub) throw new ApiError(404, "Client subscription record not found");

  const payReq = sub.paymentRequests.id(requestId);
  if (!payReq) throw new ApiError(404, "Payment request not found");
  if (payReq.status !== "PENDING") {
    throw new ApiError(400, `Payment request is already ${payReq.status}`);
  }

  if (decision === "REJECTED") {
    payReq.status = "REJECTED";
    payReq.reviewedNote = reviewedNote || "UTR could not be verified in bank statement";
    payReq.reviewedAt = new Date();
    await sub.save();

    await writeAudit({
      req,
      module: "saas-provider",
      entityType: "PaymentRequest",
      entityId: sub._id,
      action: "REJECT",
      newValues: { requestNumber: payReq.requestNumber, reviewedNote: payReq.reviewedNote },
    });

    return listAllTenantsForProvider();
  }

  const plan = await getPlanByCode(payReq.requestedPlanCode);
  const days = Number(validityDays) || (payReq.billingCycle === "yearly" ? 365 : 30);

  payReq.status = "APPROVED";
  payReq.reviewedNote = reviewedNote || "Payment verified & plan activated";
  payReq.reviewedAt = new Date();

  sub.planCode = plan.code;
  sub.billingCycle = payReq.billingCycle;
  sub.status = "ACTIVE";
  sub.suspensionReason = "";
  sub.enabledModuleOverrides = [];
  sub.disabledModuleOverrides = [];
  sub.currentPeriodStart = new Date();
  sub.currentPeriodEnd = new Date(Date.now() + days * 86400000);

  sub.billingHistory.unshift({
    invoiceNumber: `INV-${sub.clientCode || "SUB"}-${new Date().getFullYear()}-${String(sub.billingHistory.length + 1).padStart(4, "0")}`,
    planCode: plan.code,
    planName: plan.name,
    billingCycle: payReq.billingCycle,
    amount: payReq.amount,
    currency: "INR",
    utrNumber: payReq.utrNumber,
    paymentMode: "UPI QR Verified",
    status: "PAID",
    paidAt: new Date(),
    notes: `Verified UTR ${payReq.utrNumber} (${payReq.requestNumber})`,
  });

  sub.updatedBy = req.user?._id || null;
  await sub.save();

  await writeAudit({
    req,
    module: "saas-provider",
    entityType: "Subscription",
    entityId: sub._id,
    action: "APPROVE",
    newValues: { planCode: plan.code, utrNumber: payReq.utrNumber, validTill: sub.currentPeriodEnd },
  });

  await emitAlert({
    type: "SUBSCRIPTION_ACTIVATED",
    severity: "info",
    title: `Payment Verified: ${plan.name} Activated!`,
    message: `Your payment (UTR: ${payReq.utrNumber}) is verified. ${plan.name} is now active until ${sub.currentPeriodEnd.toLocaleDateString("en-IN")}.`,
    route: "/subscription",
    entityType: "Subscription",
    entityId: sub._id,
    targetRoles: ["Admin/Owner"],
  });

  return listAllTenantsForProvider();
}

/**
 * SAAS PROVIDER (SUPER ADMIN) ACTION: Modify Client Plan, Kill-Switch (Suspend/Resume), Custom Modules, Quotas, & Provider QR Settings
 */
export async function updateTenantByProvider(tenantId, body, req) {
  const sub = tenantId
    ? await Subscription.findById(tenantId)
    : await ensureSubscription();
  if (!sub) throw new ApiError(404, "Client subscription record not found");

  const prevPlan = sub.planCode;
  const prevStatus = sub.status;

  const {
    planCode,
    billingCycle,
    organizationName,
    contactPerson,
    contactEmail,
    contactPhone,
    city,
    autoRenew,
    status,
    suspensionReason,
    extendDays,
    enabledModuleOverrides,
    disabledModuleOverrides,
    customLimits,
    providerPaymentConfig,
    recordManualPayment,
    manualUtr,
  } = body;

  if (planCode) {
    const plan = await getPlanByCode(planCode);
    if (!plan) throw new ApiError(400, `Invalid subscription plan: ${planCode}`);
    sub.planCode = plan.code;
  }
  if (billingCycle === "monthly" || billingCycle === "yearly") {
    sub.billingCycle = billingCycle;
  }
  if (organizationName !== undefined) sub.organizationName = String(organizationName).trim();
  if (contactPerson !== undefined) sub.contactPerson = String(contactPerson).trim();
  if (contactEmail !== undefined) sub.contactEmail = String(contactEmail).trim();
  if (contactPhone !== undefined) sub.contactPhone = String(contactPhone).trim();
  if (city !== undefined) sub.city = String(city).trim();
  if (autoRenew !== undefined) sub.autoRenew = Boolean(autoRenew);

  if (status && ["ACTIVE", "TRIAL", "PAST_DUE", "SUSPENDED", "EXPIRED"].includes(status)) {
    sub.status = status;
    if (status === "ACTIVE") {
      sub.suspensionReason = "";
      if (new Date(sub.currentPeriodEnd) < new Date()) {
        sub.currentPeriodEnd = new Date(Date.now() + (sub.billingCycle === "yearly" ? 365 : 30) * 86400000);
      }
    }
  }
  if (suspensionReason !== undefined) {
    sub.suspensionReason = String(suspensionReason).trim();
  }
  if (extendDays && Number(extendDays) > 0) {
    const base = new Date(sub.currentPeriodEnd) > new Date() ? new Date(sub.currentPeriodEnd) : new Date();
    sub.currentPeriodEnd = new Date(base.getTime() + Number(extendDays) * 86400000);
    if (sub.status === "EXPIRED") sub.status = "ACTIVE";
  }
  if (Array.isArray(enabledModuleOverrides)) {
    sub.enabledModuleOverrides = enabledModuleOverrides;
  }
  if (Array.isArray(disabledModuleOverrides)) {
    sub.disabledModuleOverrides = disabledModuleOverrides;
  }
  if (customLimits && typeof customLimits === "object") {
    sub.customLimits = {
      maxUsers: customLimits.maxUsers === "" || customLimits.maxUsers === null ? null : Number(customLimits.maxUsers),
      maxMachines: customLimits.maxMachines === "" || customLimits.maxMachines === null ? null : Number(customLimits.maxMachines),
      maxMonthlyOrders: customLimits.maxMonthlyOrders === "" || customLimits.maxMonthlyOrders === null ? null : Number(customLimits.maxMonthlyOrders),
      maxRawMaterials: customLimits.maxRawMaterials === "" || customLimits.maxRawMaterials === null ? null : Number(customLimits.maxRawMaterials),
    };
  }
  if (providerPaymentConfig && typeof providerPaymentConfig === "object") {
    sub.providerPaymentConfig = {
      ...sub.providerPaymentConfig?.toObject?.(),
      ...providerPaymentConfig,
    };
  }
  if (recordManualPayment) {
    const activePlan = await getPlanByCode(sub.planCode);
    const amount = sub.billingCycle === "yearly" ? activePlan.yearlyPrice : activePlan.monthlyPrice;
    sub.billingHistory.unshift({
      invoiceNumber: `INV-${sub.clientCode || "SUB"}-${new Date().getFullYear()}-${String(sub.billingHistory.length + 1).padStart(4, "0")}`,
      planCode: activePlan.code,
      planName: activePlan.name,
      billingCycle: sub.billingCycle,
      amount,
      currency: "INR",
      utrNumber: manualUtr || "MANUAL-CASH-UPI",
      paymentMode: "Verified by Provider",
      status: "PAID",
      paidAt: new Date(),
      notes: `Payment recorded by Provider (${prevPlan} -> ${activePlan.code})`,
    });
  }

  sub.updatedBy = req.user?._id || null;
  await sub.save();

  await writeAudit({
    req,
    module: "saas-provider",
    entityType: "Subscription",
    entityId: sub._id,
    action: "UPDATE",
    oldValues: { planCode: prevPlan, status: prevStatus },
    newValues: { planCode: sub.planCode, status: sub.status, currentPeriodEnd: sub.currentPeriodEnd },
  });

  return listAllTenantsForProvider();
}
