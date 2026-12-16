import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.model.js";
import ApiError from "../utils/ApiError.js";
import { ensureSubscription, resolveEffectivePlan } from "../services/subscription.service.js";

export function isProviderSuperAdmin(user) {
  const roleName = String(user?.role?.name || "").toLowerCase();
  return roleName === "super admin";
}

export function resolveEffectivePermissions(user, subscription = null) {
  if (!user || !user.role) return [];
  const roleName = String(user.role.name || "").toLowerCase();
  if (roleName === "super admin") {
    return ["*"];
  }
  if (roleName === "admin/owner") {
    return ["*"];
  }
  const rolePerms = (user.role.permissions || []).map((p) =>
    typeof p === "object" ? p.name : String(p),
  );
  const granted = Array.isArray(user.grantedPermissions)
    ? user.grantedPermissions
    : [];
  const revokedSet = new Set(
    Array.isArray(user.revokedPermissions) ? user.revokedPermissions : [],
  );

  const merged = new Set([...rolePerms, ...granted]);
  for (const r of revokedSet) {
    merged.delete(r);
  }

  const allowedModules = subscription?.allowedModules
    ? new Set(subscription.allowedModules)
    : null;

  return Array.from(merged).filter((perm) => {
    if (String(perm).startsWith("saas-provider.")) return false;
    if (!allowedModules) return true;
    const mod = String(perm).split(".")[0];
    return allowedModules.has(mod);
  });
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : req.cookies?.accessToken;
    if (!token) throw new ApiError(401, "Authentication required");

    const payload = verifyAccessToken(token);
    const user = await User.findOne({
      _id: payload.sub,
      isDeleted: false,
      isActive: true,
    }).populate({
      path: "role",
      match: { isDeleted: false },
      populate: { path: "permissions", match: { isDeleted: false } },
    });

    if (!user || !user.role) {
      throw new ApiError(401, "User account is unavailable");
    }

    // SINGLE-DEVICE LOGIN CHECK: If another device signed in, activeSessionId changed
    if (user.activeSessionId && payload.sid && user.activeSessionId !== payload.sid) {
      throw new ApiError(
        401,
        "SESSION_REPLACED: You were logged out because your account was signed in on another screen/device."
      );
    }

    const subDoc = await ensureSubscription();
    const subscription = await resolveEffectivePlan(subDoc);

    user.effectivePermissions = resolveEffectivePermissions(user, subscription);
    user.isProviderSuperAdmin = isProviderSuperAdmin(user);
    req.user = user;
    req.subscription = subscription;
    next();
  } catch (err) {
    next(
      err instanceof ApiError
        ? err
        : new ApiError(401, "Invalid or expired access token"),
    );
  }
}
