import React, { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Crown,
  Edit3,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Sliders,
  Sparkles,
  XCircle,
} from "lucide-react";
import { subscriptionService } from "@/services/subscription.service";
import { compressQrImageToDataUrl, DEFAULT_OFFLINE_QR_SVG } from "@/utils/qrAsset";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonRadioGroup,
  CommonSegmentedTabs,
  CommonSelect,
  CommonSwitch,
  CommonTextarea,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
  StatusBadge,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateDDMMMYYYY } from "@/utils/dateFormat";

const ALL_ERP_MODULES = [
  { key: "dashboard", label: "Dashboard & KPIs", core: true },
  { key: "raw-materials", label: "Raw Material Master" },
  { key: "suppliers", label: "Supplier Master" },
  { key: "purchase-orders", label: "Purchase Orders (PO)" },
  { key: "stock-in", label: "Stock In (GRN)" },
  { key: "stock-out", label: "Stock Out (Issue)" },
  { key: "stock-ledger", label: "Stock Ledger & Adjustments" },
  { key: "customer-orders", label: "Customer Orders & GM Gate" },
  { key: "production-plans", label: "Machine & Shift Planning" },
  { key: "job-cards", label: "Floor Job Cards" },
  { key: "shift-closings", label: "Shift Closing & Alerts" },
  { key: "packing", label: "Packing & Finished Goods" },
  { key: "dispatch", label: "Finished Goods Dispatch" },
  { key: "reports", label: "MIS & Valuation Reports" },
  { key: "masters", label: "Plant & Die Masters" },
  { key: "users", label: "Employees & Access" },
  { key: "roles", label: "Roles & Matrix" },
  { key: "settings", label: "Factory Rules" },
  { key: "audit-logs", label: "Security Audit Trail" },
  { key: "subscription", label: "Subscription & Plan", core: true },
];

export const ProviderConsolePage: React.FC = () => {
  const toast = useToast();
  const { refreshSubscription } = useAuth();
  const [activeTab, setActiveTab] = useState<"clients" | "plans" | "payments">("clients");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);

  // Edit Client Subscription Drawer
  const [editOpen, setEditOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    organizationName: "",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    city: "",
    planCode: "STARTER",
    billingCycle: "yearly",
    status: "ACTIVE",
    suspensionReason: "",
    extendDays: "",
    enabledModules: [] as string[],
    maxUsers: "",
    maxMachines: "",
    maxMonthlyOrders: "",
    maxRawMaterials: "",
    recordManualPayment: false,
    manualUtr: "",
  });

  // Edit Plan Template Drawer
  const [planEditOpen, setPlanEditOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [planForm, setPlanForm] = useState({
    code: "",
    name: "",
    tagline: "",
    badge: "",
    monthlyPrice: 0,
    yearlyPrice: 0,
    isPopular: false,
    maxUsers: 5,
    maxMachines: 3,
    maxMonthlyOrders: 150,
    maxRawMaterials: 100,
    allowedModules: [] as string[],
    features: {
      liveAlerts: false,
      excelImportExport: false,
      auditTrail: false,
      advancedMisReports: false,
      multiShiftClosing: false,
      customUserOverrides: false,
    },
  });

  // Add New Client Drawer
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [newClient, setNewClient] = useState({
    organizationName: "",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    city: "",
    planCode: "GROWTH",
    billingCycle: "yearly",
    validityDays: 365,
  });

  // Provider UPI QR Settings Drawer
  const [qrConfigOpen, setQrConfigOpen] = useState(false);
  const [qrConfig, setQrConfig] = useState({
    providerName: "Techezy Hub",
    upiId: "7452828495@ptyes",
    upiPayeeName: "Techezy Hub",
    qrImageUrl: "",
    supportPhone: "+91-7452828495",
    supportEmail: "kunalkuswah7480@gmail.com",
    paymentInstructions: "",
  });

  const loadProviderData = async () => {
    setLoading(true);
    try {
      const data = await subscriptionService.getProviderTenants();
      setTenants(data.tenants || []);
      setPendingPayments(data.pendingPayments || []);
      setPlans(data.plans || []);

      const primary = (data.tenants || []).find((t: any) => t.isPrimary) || (data.tenants || [])[0];
      if (primary) {
        refreshSubscription(primary);
        if (primary.providerPaymentConfig) {
          setQrConfig({
            providerName: primary.providerPaymentConfig.providerName || "Techezy Hub",
            upiId: primary.providerPaymentConfig.upiId || "7452828495@ptyes",
            upiPayeeName: primary.providerPaymentConfig.upiPayeeName || "Techezy Hub",
            qrImageUrl: primary.providerPaymentConfig.qrImageUrl || "",
            supportPhone: primary.providerPaymentConfig.supportPhone || "",
            supportEmail: primary.providerPaymentConfig.supportEmail || "",
            paymentInstructions: primary.providerPaymentConfig.paymentInstructions || "",
          });
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load SaaS Provider console");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviderData();
  }, []);

  const openManageTenant = (tenant: any) => {
    setEditingTenant(tenant);
    setEditForm({
      organizationName: tenant.organizationName || "",
      contactPerson: tenant.contactPerson || "",
      contactEmail: tenant.contactEmail || "",
      contactPhone: tenant.contactPhone || "",
      city: tenant.city || "",
      planCode: tenant.planCode || "STARTER",
      billingCycle: tenant.billingCycle || "yearly",
      status: tenant.status || "ACTIVE",
      suspensionReason: tenant.suspensionReason || "",
      extendDays: "",
      enabledModules: tenant.allowedModules || [],
      maxUsers: String(tenant.limits?.maxUsers || ""),
      maxMachines: String(tenant.limits?.maxMachines || ""),
      maxMonthlyOrders: String(tenant.limits?.maxMonthlyOrders || ""),
      maxRawMaterials: String(tenant.limits?.maxRawMaterials || ""),
      recordManualPayment: false,
      manualUtr: "",
    });
    setEditOpen(true);
  };

  const openEditPlanTemplate = (plan: any) => {
    setEditingPlan(plan);
    setPlanForm({
      code: plan.code,
      name: plan.name || "",
      tagline: plan.tagline || "",
      badge: plan.badge || "",
      monthlyPrice: Number(plan.monthlyPrice || 0),
      yearlyPrice: Number(plan.yearlyPrice || 0),
      isPopular: Boolean(plan.isPopular),
      maxUsers: Number(plan.limits?.maxUsers || 5),
      maxMachines: Number(plan.limits?.maxMachines || 3),
      maxMonthlyOrders: Number(plan.limits?.maxMonthlyOrders || 150),
      maxRawMaterials: Number(plan.limits?.maxRawMaterials || 100),
      allowedModules: Array.from(new Set([...(plan.allowedModules || []), "dashboard", "subscription"])),
      features: {
        liveAlerts: Boolean(plan.features?.liveAlerts),
        excelImportExport: Boolean(plan.features?.excelImportExport),
        auditTrail: Boolean(plan.features?.auditTrail),
        advancedMisReports: Boolean(plan.features?.advancedMisReports),
        multiShiftClosing: Boolean(plan.features?.multiShiftClosing),
        customUserOverrides: Boolean(plan.features?.customUserOverrides),
      },
    });
    setPlanEditOpen(true);
  };

  const handleSavePlanTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan?.code) return;
    setSaving(true);
    try {
      await subscriptionService.updatePlanTemplate(editingPlan.code, {
        name: planForm.name,
        tagline: planForm.tagline,
        badge: planForm.badge,
        monthlyPrice: Number(planForm.monthlyPrice),
        yearlyPrice: Number(planForm.yearlyPrice),
        isPopular: planForm.isPopular,
        limits: {
          maxUsers: Number(planForm.maxUsers),
          maxMachines: Number(planForm.maxMachines),
          maxMonthlyOrders: Number(planForm.maxMonthlyOrders),
          maxRawMaterials: Number(planForm.maxRawMaterials),
        },
        allowedModules: planForm.allowedModules,
        features: planForm.features,
      });
      toast.success(`Updated ${planForm.name} plan configuration across the platform!`);
      setPlanEditOpen(false);
      loadProviderData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update plan template");
    } finally {
      setSaving(false);
    }
  };

  const handlePlanChangeInDrawer = (newPlanCode: string) => {
    const planObj = plans.find((p) => p.code === newPlanCode);
    setEditForm((prev) => ({
      ...prev,
      planCode: newPlanCode,
      enabledModules: planObj
        ? Array.from(new Set([...planObj.allowedModules, "dashboard", "subscription"]))
        : prev.enabledModules,
      maxUsers: planObj ? String(planObj.limits.maxUsers) : prev.maxUsers,
      maxMachines: planObj ? String(planObj.limits.maxMachines) : prev.maxMachines,
      maxMonthlyOrders: planObj ? String(planObj.limits.maxMonthlyOrders) : prev.maxMonthlyOrders,
      maxRawMaterials: planObj ? String(planObj.limits.maxRawMaterials) : prev.maxRawMaterials,
    }));
  };

  const handleSaveTenantChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant?._id) return;
    setSaving(true);
    try {
      const basePlan = plans.find((p) => p.code === editForm.planCode);
      const baseSet = new Set(basePlan?.allowedModules || []);
      const enabledOverrides = editForm.enabledModules.filter((m) => !baseSet.has(m));
      const disabledOverrides = ALL_ERP_MODULES.map((m) => m.key).filter(
        (m) => !editForm.enabledModules.includes(m)
      );

      await subscriptionService.updateTenantByProvider(editingTenant._id, {
        organizationName: editForm.organizationName,
        contactPerson: editForm.contactPerson,
        contactEmail: editForm.contactEmail,
        contactPhone: editForm.contactPhone,
        city: editForm.city,
        planCode: editForm.planCode,
        billingCycle: editForm.billingCycle,
        status: editForm.status,
        suspensionReason: editForm.suspensionReason,
        extendDays: editForm.extendDays ? Number(editForm.extendDays) : undefined,
        enabledModuleOverrides: enabledOverrides,
        disabledModuleOverrides: disabledOverrides,
        customLimits: {
          maxUsers: editForm.maxUsers,
          maxMachines: editForm.maxMachines,
          maxMonthlyOrders: editForm.maxMonthlyOrders,
          maxRawMaterials: editForm.maxRawMaterials,
        },
        recordManualPayment: editForm.recordManualPayment,
        manualUtr: editForm.manualUtr,
      });
      toast.success(`Updated license & entitlements for ${editForm.organizationName}`);
      setEditOpen(false);
      loadProviderData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update client license");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickSuspendToggle = async (tenant: any) => {
    const nextStatus = tenant.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const reason =
      nextStatus === "SUSPENDED"
        ? window.prompt("Enter reason for pausing client service (shown on client lock screen):", "Subscription payment overdue. Please clear dues via UPI QR.") ||
        "Subscription payment overdue."
        : "";
    try {
      await subscriptionService.updateTenantByProvider(tenant._id, {
        status: nextStatus,
        suspensionReason: reason,
      });
      toast.success(
        nextStatus === "SUSPENDED"
          ? `Service STOPPED for ${tenant.organizationName}`
          : `Service RESUMED for ${tenant.organizationName}`
      );
      loadProviderData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  const handleReviewPayment = async (reqItem: any, decision: "APPROVED" | "REJECTED") => {
    const reviewedNote =
      decision === "APPROVED"
        ? `UPI UTR ${reqItem.utrNumber} verified in bank statement`
        : window.prompt("Enter rejection reason for client:") || "UTR not matched in bank statement";
    try {
      await subscriptionService.reviewPaymentRequest(reqItem.tenantId, reqItem._id, {
        decision,
        reviewedNote,
      });
      toast.success(
        decision === "APPROVED"
          ? `Payment approved & ${reqItem.requestedPlanName} activated!`
          : "Payment request rejected"
      );
      loadProviderData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to review payment");
    }
  };

  const handleSaveQrConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const primary = tenants.find((t) => t.isPrimary) || tenants[0];
    if (!primary?._id) return;
    setSaving(true);
    try {
      await subscriptionService.updateTenantByProvider(primary._id, {
        providerPaymentConfig: qrConfig,
      });
      toast.success("Official UPI QR Scanner & Billing settings saved");
      setQrConfigOpen(false);
      loadProviderData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save QR settings");
    } finally {
      setSaving(false);
    }
  };

  const paymentColumns: GridColumn[] = [
    { key: "requestNumber", title: "Req ID", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.requestNumber} /> },
    { key: "organizationName", title: "Client Organization", width: 220, render: (r) => <strong>{r.organizationName}</strong> },
    { key: "requestedPlanName", title: "Plan & Cycle", width: 200, render: (r) => <span>{r.requestedPlanName} ({r.billingCycle})</span> },
    { key: "amount", title: "Amount", width: 120, render: (r) => <span className="font-mono font-bold text-blue-600">₹{Number(r.amount || 0).toLocaleString("en-IN")}</span> },
    { key: "utrNumber", title: "Submitted UTR / Ref", width: 170, render: (r) => <CodePill code={r.utrNumber} /> },
    { key: "payerName", title: "Payer", width: 160, render: (r) => r.payerName || r.requestedByName || "—" },
    {
      key: "actions", title: "Verify Payment", width: 220, align: "right",
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button type="button" onClick={() => handleReviewPayment(r, "APPROVED")} className={COMMON_UI.pillBtnPrimary}>
            <CheckCircle2 size={13} /> Verify & Activate
          </button>
          <button
            type="button"
            onClick={() => handleReviewPayment(r, "REJECTED")}
            className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 text-rose-600 px-3 py-1.5 text-xs font-bold hover:bg-rose-500/20 cursor-pointer"
          >
            <XCircle size={13} /> Reject
          </button>
        </div>
      ),
    },
  ];

  const tenantColumns: GridColumn[] = [
    { key: "clientCode", title: "Client ID", width: 125, pinned: true, locked: true, render: (r) => <CodePill code={r.clientCode || "CLT-001"} /> },
    {
      key: "organizationName", title: "Client / Factory", width: 240,
      render: (r) => (
        <div>
          <div className="font-bold text-[var(--text-primary)]">{r.organizationName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{r.contactPerson} • {r.contactEmail}</div>
        </div>
      ),
    },
    {
      key: "planName", title: "Active Plan", width: 200,
      render: (r) => (
        <div>
          <span className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
            <Crown size={13} /> {r.planName}
          </span>
          <div className="text-[11px] text-[var(--text-muted)] capitalize">
            {r.billingCycle} • {r.allowedModules?.length || 0} modules
          </div>
        </div>
      ),
    },
    {
      key: "status", title: "Service Status", width: 145,
      render: (r) => (
        <StatusBadge
          label={r.status}
          tone={r.status === "ACTIVE" ? "emerald" : r.status === "SUSPENDED" || r.status === "EXPIRED" ? "rose" : "amber"}
        />
      ),
    },
    {
      key: "currentPeriodEnd", title: "Valid Until", width: 140,
      render: (r) => <span className="font-mono text-xs">{formatDateDDMMMYYYY(r.currentPeriodEnd)}</span>,
    },
    {
      key: "actions", title: "Provider Controls", width: 260, align: "right",
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button type="button" onClick={() => openManageTenant(r)} className={COMMON_UI.pillBtnGhost}>
            <Edit3 size={12} /> Edit Client & Modules
          </button>
          <button
            type="button"
            onClick={() => handleQuickSuspendToggle(r)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${r.status === "SUSPENDED"
                ? "bg-blue-500/15 text-blue-600 hover:bg-blue-500/25"
                : "bg-rose-500/12 text-rose-600 hover:bg-rose-500/20"
              }`}
          >
            {r.status === "SUSPENDED" ? <><PlayCircle size={13} /> Resume</> : <><PauseCircle size={13} /> Stop Service</>}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="SAAS PRODUCT OWNER CONSOLE"
        title="Client Licenses, Plan Templates & UPI Verifications"
        description="Edit subscription tier definitions, manage client tenants, verify UPI QR payments, and control service access."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setQrConfigOpen(true)} className={COMMON_UI.pillBtnGhost}>
              <QrCode size={14} className="text-[#2563EB]" />
              <span>UPI QR Settings</span>
            </button>
            <button type="button" onClick={() => setAddClientOpen(true)} className={COMMON_UI.pillBtnPrimary}>
              <Plus size={15} />
              <span>Onboard Client</span>
            </button>
          </div>
        }
      />

      <div>
        <CommonSegmentedTabs
          id="provider_console_tabs"
          value={activeTab}
          onChange={(v) => setActiveTab(v as any)}
          options={[
            { label: "Client Organizations", value: "clients", icon: <Building2 size={13} />, count: tenants.length },
            { label: "Editable Subscription Plans", value: "plans", icon: <Sliders size={13} />, count: plans.length },
            { label: "UPI Payment Queue", value: "payments", icon: <ShieldCheck size={13} />, count: pendingPayments.length },
          ]}
        />
      </div>

      {/* TAB 1: Client Organizations */}
      {activeTab === "clients" && (
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className="flex items-center gap-2.5 mb-4">
            <Building2 size={18} className="text-[#2563EB]" />
            <div>
              <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] m-0">
                Client Organizations & License Control
              </h3>
              <p className="text-xs text-[var(--text-muted)] m-0">
                Edit client profile, switch active plan, override individual modules, or stop service immediately
              </p>
            </div>
          </div>
          <CommonDataGrid
            gridId="saas_client_tenants"
            columns={tenantColumns}
            data={tenants}
            loading={loading}
            onRefresh={loadProviderData}
            tableHeight="360px"
          />
        </div>
      )}

      {/* TAB 2: Editable Subscription Plan Templates */}
      {activeTab === "plans" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div key={plan.code} className={`${COMMON_UI.bentoCard} p-6 flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <CodePill code={plan.code} />
                  {plan.isPopular && <StatusBadge label="POPULAR" tone="emerald" />}
                </div>
                <h3 className="font-heading text-lg font-extrabold text-[var(--text-primary)] m-0">{plan.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{plan.tagline}</p>

                <div className="mt-4 p-3.5 rounded-2xl bg-[var(--bg-subtle)]/80 border border-[var(--border-color)] flex items-center justify-between">
                  <div>
                    <div className="text-[10.5px] font-bold uppercase text-[var(--text-muted)]">Monthly</div>
                    <div className="text-base font-heading font-extrabold text-[var(--text-primary)]">
                      ₹{Number(plan.monthlyPrice || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10.5px] font-bold uppercase text-[var(--text-muted)]">Yearly</div>
                    <div className="text-base font-heading font-extrabold text-[#2563EB] dark:text-[#60A5FA]">
                      ₹{Number(plan.yearlyPrice || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                    <span className="text-[var(--text-muted)] block text-[10.5px]">Max Users</span>
                    <strong>{plan.limits?.maxUsers >= 9999 ? "Unlimited" : plan.limits?.maxUsers}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                    <span className="text-[var(--text-muted)] block text-[10.5px]">Max Machines</span>
                    <strong>{plan.limits?.maxMachines >= 9999 ? "Unlimited" : plan.limits?.maxMachines}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                    <span className="text-[var(--text-muted)] block text-[10.5px]">Monthly Orders</span>
                    <strong>{plan.limits?.maxMonthlyOrders >= 999999 ? "Unlimited" : plan.limits?.maxMonthlyOrders}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/40">
                    <span className="text-[var(--text-muted)] block text-[10.5px]">Modules Included</span>
                    <strong>{plan.allowedModules?.length || 0} Modules</strong>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => openEditPlanTemplate(plan)}
                  className={`${COMMON_UI.pillBtnPrimary} w-full py-2.5`}
                >
                  <Edit3 size={14} /> Edit {plan.name} Limits & Modules
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Pending UPI QR Payment Approvals */}
      {activeTab === "payments" && (
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className="flex items-center gap-2.5 mb-4">
            <ShieldCheck size={18} className="text-amber-500" />
            <div>
              <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] m-0">
                Pending UPI QR Payment Verifications ({pendingPayments.length})
              </h3>
              <p className="text-xs text-[var(--text-muted)] m-0">
                Verify UTR in your UPI/Bank app before clicking "Verify & Activate"
              </p>
            </div>
          </div>
          <CommonDataGrid
            gridId="saas_pending_payments"
            rowKey="requestNumber"
            columns={paymentColumns}
            data={pendingPayments}
            loading={loading}
            onRefresh={loadProviderData}
            tableHeight="320px"
          />
        </div>
      )}

      {/* Drawer A: Edit Subscription Plan Template (Prices, Limits, Modules) */}
      <SlideOverDrawer
        open={planEditOpen}
        onClose={() => setPlanEditOpen(false)}
        title={`Edit Plan Template: ${editingPlan?.code || ""}`}
        subtitle="Changes apply immediately to pricing cards and active tenants on this plan"
        icon={<Layers size={18} />}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSavePlanTemplate} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <CommonInput label="Plan Display Name" required value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
            <CommonInput label="Badge Label" value={planForm.badge} onChange={(e) => setPlanForm({ ...planForm, badge: e.target.value })} />
            <CommonInput containerClassName="sm:col-span-2" label="Plan Tagline" value={planForm.tagline} onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })} />
            <CommonInput label="Monthly Price (₹)" type="number" prefixText="₹" required value={planForm.monthlyPrice} onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: Number(e.target.value) })} />
            <CommonInput label="Yearly Price (₹)" type="number" prefixText="₹" required value={planForm.yearlyPrice} onChange={(e) => setPlanForm({ ...planForm, yearlyPrice: Number(e.target.value) })} />
          </div>

          <div className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/55">
            <CommonSwitch
              checked={planForm.isPopular}
              onChange={(val) => setPlanForm({ ...planForm, isPopular: val })}
              label="Highlight as Popular Plan"
              description="Displays featured badge on client upgrade screen"
            />
          </div>

          <div>
            <div className="text-xs font-extrabold text-[var(--text-primary)] mb-2.5">Resource Quotas & Limits</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <CommonInput label="Max Users" type="number" value={planForm.maxUsers} onChange={(e) => setPlanForm({ ...planForm, maxUsers: Number(e.target.value) })} />
              <CommonInput label="Max Machines" type="number" value={planForm.maxMachines} onChange={(e) => setPlanForm({ ...planForm, maxMachines: Number(e.target.value) })} />
              <CommonInput label="Monthly Orders" type="number" value={planForm.maxMonthlyOrders} onChange={(e) => setPlanForm({ ...planForm, maxMonthlyOrders: Number(e.target.value) })} />
              <CommonInput label="Raw Materials" type="number" value={planForm.maxRawMaterials} onChange={(e) => setPlanForm({ ...planForm, maxRawMaterials: Number(e.target.value) })} />
            </div>
          </div>

          <div>
            <div className="text-xs font-extrabold text-[var(--text-primary)] mb-2.5 flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#2563EB]" />
              <span>Modules Included in {planForm.name}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {ALL_ERP_MODULES.map((mod) => {
                const checked = planForm.allowedModules.includes(mod.key);
                return (
                  <div key={mod.key} className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
                    <CommonSwitch
                      checked={checked}
                      disabled={Boolean(mod.core)}
                      onChange={(val) =>
                        setPlanForm((prev) => ({
                          ...prev,
                          allowedModules: val
                            ? Array.from(new Set([...prev.allowedModules, mod.key]))
                            : prev.allowedModules.filter((k) => k !== mod.key),
                        }))
                      }
                      label={mod.label}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setPlanEditOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}>
              <Save size={14} /> {saving ? "Saving..." : "Save Plan Template"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Drawer B: Edit Client Tenant License, Modules, Quotas & Kill-Switch */}
      <SlideOverDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Client: ${editingTenant?.organizationName || ""}`}
        subtitle={`Client Code: ${editingTenant?.clientCode || ""}`}
        icon={<Crown size={18} />}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveTenantChanges} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <CommonInput label="Organization Name" required value={editForm.organizationName} onChange={(e) => setEditForm({ ...editForm, organizationName: e.target.value })} />
            <CommonInput label="Owner / Contact Person" value={editForm.contactPerson} onChange={(e) => setEditForm({ ...editForm, contactPerson: e.target.value })} />
            <CommonInput label="Contact Email" value={editForm.contactEmail} onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })} />
            <CommonInput label="Contact Phone" value={editForm.contactPhone} onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })} />
            <CommonInput containerClassName="sm:col-span-2" label="City / Location" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
          </div>

          <CommonRadioGroup
            label="Assigned Subscription Tier"
            layout="cards"
            value={editForm.planCode}
            onChange={handlePlanChangeInDrawer}
            options={plans.map((p) => ({
              label: p.name,
              value: p.code,
              badge: `₹${p.monthlyPrice}/mo`,
              description: `${p.allowedModules.length} modules • Up to ${p.limits.maxUsers >= 9999 ? "Unlimited" : p.limits.maxUsers} users`,
            }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <CommonSelect
              label="Service Status (Kill-Switch)"
              clearable={false}
              value={editForm.status}
              onChange={(val) => setEditForm({ ...editForm, status: val })}
              options={[
                { label: "ACTIVE (Running)", value: "ACTIVE" },
                { label: "TRIAL", value: "TRIAL" },
                { label: "PAST_DUE (Grace)", value: "PAST_DUE" },
                { label: "SUSPENDED (Blocked)", value: "SUSPENDED" },
                { label: "EXPIRED", value: "EXPIRED" },
              ]}
            />
            <CommonSelect
              label="Billing Cycle"
              clearable={false}
              value={editForm.billingCycle}
              onChange={(val) => setEditForm({ ...editForm, billingCycle: val })}
              options={[
                { label: "Monthly", value: "monthly" },
                { label: "Yearly", value: "yearly" },
              ]}
            />
            <CommonInput
              label="Extend Validity (+Days)"
              type="number"
              placeholder="e.g. 30 or 365"
              value={editForm.extendDays}
              onChange={(e) => setEditForm({ ...editForm, extendDays: e.target.value })}
            />
          </div>

          {editForm.status === "SUSPENDED" && (
            <CommonInput
              label="Suspension Message (Displayed to Client)"
              value={editForm.suspensionReason}
              onChange={(e) => setEditForm({ ...editForm, suspensionReason: e.target.value })}
              placeholder="Payment overdue. Please pay via UPI QR to restore access."
            />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <CommonInput label="Max Users" type="number" value={editForm.maxUsers} onChange={(e) => setEditForm({ ...editForm, maxUsers: e.target.value })} />
            <CommonInput label="Max Machines" type="number" value={editForm.maxMachines} onChange={(e) => setEditForm({ ...editForm, maxMachines: e.target.value })} />
            <CommonInput label="Monthly Orders" type="number" value={editForm.maxMonthlyOrders} onChange={(e) => setEditForm({ ...editForm, maxMonthlyOrders: e.target.value })} />
            <CommonInput label="Raw Materials" type="number" value={editForm.maxRawMaterials} onChange={(e) => setEditForm({ ...editForm, maxRawMaterials: e.target.value })} />
          </div>

          <div className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 flex flex-col gap-3">
            <CommonSwitch
              checked={editForm.recordManualPayment}
              onChange={(val) => setEditForm({ ...editForm, recordManualPayment: val })}
              label="Mark Payment Received & Generate Paid Invoice"
              description="Turn ON if you received money directly on your scanner/bank"
            />
            {editForm.recordManualPayment && (
              <CommonInput
                label="Payment UTR / Cash Receipt Note"
                placeholder="e.g. UPI-435198234512"
                value={editForm.manualUtr}
                onChange={(e) => setEditForm({ ...editForm, manualUtr: e.target.value })}
              />
            )}
          </div>

          <div>
            <div className="text-xs font-extrabold text-[var(--text-primary)] mb-2.5 flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#2563EB]" />
              <span>Customize Enabled Modules for This Client</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {ALL_ERP_MODULES.map((mod) => {
                const checked = editForm.enabledModules.includes(mod.key);
                return (
                  <div key={mod.key} className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
                    <CommonSwitch
                      checked={checked}
                      disabled={Boolean(mod.core)}
                      onChange={(val) =>
                        setEditForm((prev) => ({
                          ...prev,
                          enabledModules: val
                            ? Array.from(new Set([...prev.enabledModules, mod.key]))
                            : prev.enabledModules.filter((k) => k !== mod.key),
                        }))
                      }
                      label={mod.label}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setEditOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}>
              <Save size={14} /> {saving ? "Saving..." : "Save Client License"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Drawer C: Configure Provider Official UPI QR Scanner */}
      <SlideOverDrawer
        open={qrConfigOpen}
        onClose={() => setQrConfigOpen(false)}
        title="Provider UPI QR & Payment Scanner Settings"
        subtitle="Clients see this UPI ID and QR scanner when upgrading or renewing"
        icon={<QrCode size={18} />}
      >
        <form onSubmit={handleSaveQrConfig} className="flex flex-col gap-4">
          <CommonInput label="Your Company / Brand Name" required value={qrConfig.providerName} onChange={(e) => setQrConfig({ ...qrConfig, providerName: e.target.value })} />
          <CommonInput label="Your Official UPI ID (GPay / PhonePe / Paytm)" required value={qrConfig.upiId} onChange={(e) => setQrConfig({ ...qrConfig, upiId: e.target.value })} placeholder="yourname@okaxis" />
          <CommonInput label="Payee Account Name" required value={qrConfig.upiPayeeName} onChange={(e) => setQrConfig({ ...qrConfig, upiPayeeName: e.target.value })} />
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex flex-col items-center text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] mb-2">
              Live Scanner Preview
            </span>
            <div className="p-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <img
                src={qrConfig.qrImageUrl || DEFAULT_OFFLINE_QR_SVG}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_OFFLINE_QR_SVG; }}
                alt="QR Preview"
                className="w-40 h-40 object-contain rounded-lg"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <label className={COMMON_UI.pillBtnPrimary}>
                <QrCode size={14} />
                <span>Upload QR Image (PNG / JPG)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressQrImageToDataUrl(file, 440, 0.82);
                      setQrConfig((prev) => ({ ...prev, qrImageUrl: compressed }));
                      toast.success("QR compressed — click Save QR Config to save in DB");
                    } catch (err: any) {
                      toast.error(err?.message || "Failed to process QR image");
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              {qrConfig.qrImageUrl && (
                <button
                  type="button"
                  onClick={() => setQrConfig((prev) => ({ ...prev, qrImageUrl: "" }))}
                  className={COMMON_UI.pillBtnGhost}
                >
                  Reset to Default QR
                </button>
              )}
            </div>
          </div>
          <CommonInput label="Billing Support Phone / WhatsApp" value={qrConfig.supportPhone} onChange={(e) => setQrConfig({ ...qrConfig, supportPhone: e.target.value })} />
          <CommonTextarea label="Instructions Shown to Client" rows={3} value={qrConfig.paymentInstructions} onChange={(e) => setQrConfig({ ...qrConfig, paymentInstructions: e.target.value })} />

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setQrConfigOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}><Save size={14} /> Save QR Config</button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Drawer D: Onboard New Client Organization */}
      <SlideOverDrawer
        open={addClientOpen}
        onClose={() => setAddClientOpen(false)}
        title="Onboard New Client License"
        subtitle="Create a new client subscription record"
        icon={<Building2 size={18} />}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await subscriptionService.createClientTenant(newClient);
              toast.success("New client license created");
              setAddClientOpen(false);
              loadProviderData();
            } catch (err: any) {
              toast.error(err?.response?.data?.message || "Failed to create client");
            } finally {
              setSaving(false);
            }
          }}
          className="flex flex-col gap-4"
        >
          <CommonInput label="Client Factory / Company Name" required value={newClient.organizationName} onChange={(e) => setNewClient({ ...newClient, organizationName: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Owner Name" value={newClient.contactPerson} onChange={(e) => setNewClient({ ...newClient, contactPerson: e.target.value })} />
            <CommonInput label="Phone" value={newClient.contactPhone} onChange={(e) => setNewClient({ ...newClient, contactPhone: e.target.value })} />
            <CommonInput label="Email" type="email" value={newClient.contactEmail} onChange={(e) => setNewClient({ ...newClient, contactEmail: e.target.value })} />
            <CommonInput label="City" value={newClient.city} onChange={(e) => setNewClient({ ...newClient, city: e.target.value })} />
          </div>
          <CommonSelect
            label="Initial Plan"
            clearable={false}
            value={newClient.planCode}
            onChange={(val) => setNewClient({ ...newClient, planCode: val })}
            options={plans.map((p) => ({ label: p.name, value: p.code }))}
          />
          <CommonInput label="Validity (Days)" type="number" value={newClient.validityDays} onChange={(e) => setNewClient({ ...newClient, validityDays: Number(e.target.value) })} />

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setAddClientOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" disabled={saving} className={COMMON_UI.pillBtnPrimary}>Create Client License</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
