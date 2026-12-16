import ApiError from "../utils/ApiError.js";
import { ROUTE_TO_MODULE_MAP } from "../constants/plans.js";
import { countNonProviderActiveUsers } from "../services/subscription.service.js";
import Machine from "../models/Machine.model.js";
import CustomerOrder from "../models/CustomerOrder.model.js";
import RawMaterial from "../models/RawMaterial.model.js";

export function enforceSubscriptionAccess(req, res, next) {
  if (req.user?.isProviderSuperAdmin) {
    return next();
  }

  const sub = req.subscription;
  if (!sub) return next();

  const path = req.path || "";
  if (
    path.startsWith("/subscription") ||
    path.startsWith("/auth") ||
    path.startsWith("/alerts") ||
    path.startsWith("/roles/matrix")
  ) {
    return next();
  }

  if (sub.isExpired || sub.status === "SUSPENDED" || sub.status === "EXPIRED") {
    return next(
      new ApiError(
        402,
        `Service Paused (${sub.status}): ${sub.suspensionReason || `Your ${sub.planName} subscription requires renewal. Please submit UPI payment reference in Subscription & Billing.`}`
      )
    );
  }

  const matched = ROUTE_TO_MODULE_MAP.find((entry) =>
    path.includes(entry.prefix)
  );
  if (matched) {
    const allowedModules = sub.allowedModules || [];
    if (!allowedModules.includes(matched.module)) {
      return next(
        new ApiError(
          403,
          `Plan Restriction (${sub.planName}): The "${matched.module}" module is not active on your current subscription tier. Request an upgrade in Subscription & Billing.`
        )
      );
    }
  }

  if (req.method === "POST") {
    return enforceCreationQuotas(req, sub, next);
  }

  return next();
}

async function enforceCreationQuotas(req, sub, next) {
  try {
    const path = req.path || "";
    const limits = sub.limits || {};

    if (path === "/users" || path === "/users/") {
      const count = await countNonProviderActiveUsers();
      if (count >= limits.maxUsers) {
        return next(
          new ApiError(
            403,
            `Plan Seat Limit Reached (${count}/${limits.maxUsers} active users on ${sub.planName}). Request seat upgrade from your software provider.`
          )
        );
      }
    } else if (path.includes("/masters/machines")) {
      const count = await Machine.countDocuments({ isDeleted: false });
      if (count >= limits.maxMachines) {
        return next(
          new ApiError(
            403,
            `Machine Quota Reached (${count}/${limits.maxMachines} machines on ${sub.planName}). Upgrade plan to add more machines.`
          )
        );
      }
    } else if (path.includes("/customer-orders") && !path.includes("/review")) {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const count = await CustomerOrder.countDocuments({
        isDeleted: false,
        createdAt: { $gte: monthStart },
      });
      if (count >= limits.maxMonthlyOrders) {
        return next(
          new ApiError(
            403,
            `Monthly Order Limit Reached (${count}/${limits.maxMonthlyOrders} orders this month on ${sub.planName}). Upgrade plan to continue.`
          )
        );
      }
    } else if (path.includes("/raw-materials") && !path.includes("/import")) {
      const count = await RawMaterial.countDocuments({ isDeleted: false });
      if (count >= limits.maxRawMaterials) {
        return next(
          new ApiError(
            403,
            `Raw Material Catalog Limit Reached (${count}/${limits.maxRawMaterials} items on ${sub.planName}). Upgrade plan to add more items.`
          )
        );
      }
    }

    return next();
  } catch (err) {
    return next(err);
  }
}
