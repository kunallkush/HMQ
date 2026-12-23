import { Router } from "express";
import Role from "../models/Role.model.js";
import Permission from "../models/Permission.model.js";
import { MODULES } from "../constants/permissions.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/ApiResponse.js";
import { getPagination, getMeta, getSort } from "../utils/pagination.js";
import { escapeRegex } from "../utils/sanitize.js";
import { writeAudit } from "../utils/auditLogger.js";
import ApiError from "../utils/ApiError.js";

const r = Router();

r.get("/matrix", asyncHandler(async (req, res) => {
  const perms = await Permission.find({ isDeleted: false }).lean();
  const isProvider = Boolean(req.user?.isProviderSuperAdmin);
  const allowedModules = req.subscription?.allowedModules
    ? new Set(req.subscription.allowedModules)
    : null;

  // Never show 'saas-provider' in client role matrix, and filter modules strictly by active subscription plan!
  const filteredModules = MODULES.filter((m) => {
    if (m.key === "saas-provider") return false;
    if (isProvider) return true;
    if (!allowedModules) return true;
    return allowedModules.has(m.key);
  });

  const allowedModKeys = new Set(filteredModules.map((m) => m.key));
  const filteredPerms = perms.filter((p) => {
    const modKey = String(p.name || "").split(".")[0];
    return allowedModKeys.has(modKey);
  });

  return success(res, "Permission matrix fetched", {
    modules: filteredModules,
    permissions: filteredPerms,
  });
}));

r.get("/", checkPermission("roles.view"), asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  // Always hide Super Admin (Software Provider role) from client role listings and counts
  const f = { isDeleted: false, name: { $not: /^super\s*admin$/i } };
  if (req.query.search) {
    f.$and = [{ name: new RegExp(escapeRegex(req.query.search), "i") }];
  }
  const [data, total] = await Promise.all([
    Role.find(f).populate("permissions", "name").sort(getSort(req.query, ["name", "createdAt"], { createdAt: 1 })).skip(skip).limit(limit).lean(),
    Role.countDocuments(f),
  ]);
  return success(res, "Roles fetched", data, 200, getMeta(page, limit, total));
}));

r.post("/", checkPermission("roles.create"), asyncHandler(async (req, res) => {
  const { name, permissions = [] } = req.body;
  if (!name?.trim()) throw new ApiError(400, "Role name is required");
  if (/^super\s*admin$/i.test(name.trim())) {
    throw new ApiError(400, "Reserved system role name");
  }
  const exists = await Role.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, "i"), isDeleted: false });
  if (exists) throw new ApiError(400, "Role already exists");
  const role = await Role.create({ name: name.trim(), permissions, createdBy: req.user._id });
  await writeAudit({ req, module: "roles", entityType: "Role", entityId: role._id, action: "CREATE", newValues: { name } });
  return success(res, "Role created", role, 201);
}));

r.put("/:id", checkPermission("roles.edit"), asyncHandler(async (req, res) => {
  const { name, permissions } = req.body;
  const role = await Role.findOne({ _id: req.params.id, isDeleted: false, name: { $not: /^super\s*admin$/i } });
  if (!role) throw new ApiError(404, "Role not found");
  if (name !== undefined && !/^super\s*admin$/i.test(name.trim())) role.name = name.trim();
  if (Array.isArray(permissions)) role.permissions = permissions;
  role.updatedBy = req.user._id;
  await role.save();
  await writeAudit({ req, module: "roles", entityType: "Role", entityId: role._id, action: "UPDATE", newValues: { name: role.name } });
  return success(res, "Role updated", role);
}));

r.delete("/:id", checkPermission("roles.delete"), asyncHandler(async (req, res) => {
  const role = await Role.findOne({ _id: req.params.id, isDeleted: false, name: { $not: /^super\s*admin$/i } });
  if (!role) throw new ApiError(404, "Role not found");
  if (role.name.toLowerCase() === "admin/owner") throw new ApiError(400, "Cannot delete Admin/Owner system role");
  role.isDeleted = true;
  role.deletedAt = new Date();
  role.deletedBy = req.user._id;
  await role.save();
  return success(res, "Role deleted");
}));

export default r;
