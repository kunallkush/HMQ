import crypto from "node:crypto";
import User from "../models/User.model.js";
import Session from "../models/Session.model.js";
import PasswordReset from "../models/PasswordReset.model.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { resolveEffectivePermissions } from "../middlewares/auth.middleware.js";
import { ensureSubscription, resolveEffectivePlan } from "./subscription.service.js";
import { writeAudit } from "../utils/auditLogger.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

const sha256 = (v) => crypto.createHash("sha256").update(v).digest("hex");

function formatUserPayload(user, subscription = null) {
  const effectivePermissions = resolveEffectivePermissions(user, subscription);
  return {
    id: user._id,
    _id: user._id,
    employeeCode: user.employeeCode,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    department: user.department,
    shift: user.shift,
    grantedPermissions: user.grantedPermissions || [],
    revokedPermissions: user.revokedPermissions || [],
    effectivePermissions,
    subscription,
    role: user.role,
  };
}

export async function login({ email, password, req }) {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  })
    .select("+password")
    .populate({
      path: "role",
      populate: { path: "permissions", match: { isDeleted: false } },
    });

  if (!user) throw new ApiError(401, "Invalid email or password");
  if (!user.isActive) throw new ApiError(403, "Account is deactivated");
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new ApiError(
      423,
      "Account temporarily locked due to failed attempts",
    );
  }

  const ok = await comparePassword(password, user.password);
  if (!ok) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    await user.save();
    throw new ApiError(401, "Invalid email or password");
  }

  // SINGLE-SESSION ENFORCEMENT: Revoke all previous sessions & assign a fresh session ID
  const newSessionId = crypto.randomUUID();
  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.activeSessionId = newSessionId;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip || "";
  await user.save();

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role.name,
    sid: newSessionId,
  });
  const refreshToken = signRefreshToken({ sub: String(user._id), sid: newSessionId }, newSessionId);

  await Session.create({
    user: user._id,
    refreshTokenHash: sha256(refreshToken),
    userAgent: req.headers["user-agent"] || "",
    ipAddress: req.ip || "",
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_DAYS * 86400000),
  });

  const subscription = await resolveEffectivePlan(await ensureSubscription());

  await writeAudit({
    req: { ...req, user },
    module: "auth",
    entityType: "User",
    entityId: user._id,
    action: "LOGIN",
    description: `Single-device login activated (Session ${newSessionId.slice(0, 8)})`,
  }).catch(() => {});

  return {
    accessToken,
    refreshToken,
    user: formatUserPayload(user, subscription),
    subscription,
  };
}

export async function refresh({ token }) {
  if (!token) throw new ApiError(401, "Refresh token missing");
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new ApiError(401, "Invalid refresh token");
  }
  const session = await Session.findOne({
    refreshTokenHash: sha256(token),
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!session) {
    throw new ApiError(401, "Logged out: Your account was signed in on another device.");
  }

  const user = await User.findOne({
    _id: payload.sub,
    isDeleted: false,
    isActive: true,
  }).populate("role");
  if (!user) throw new ApiError(401, "User unavailable");

  // Check if activeSessionId still matches this refresh token's sid
  if (user.activeSessionId && payload.sid && user.activeSessionId !== payload.sid) {
    session.revokedAt = new Date();
    await session.save();
    throw new ApiError(401, "Logged out: Your account was signed in on another device.");
  }

  const activeSid = user.activeSessionId || payload.sid || crypto.randomUUID();
  session.revokedAt = new Date();
  await session.save();

  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role.name,
    sid: activeSid,
  });
  const refreshToken = signRefreshToken({ sub: String(user._id), sid: activeSid }, activeSid);
  await Session.create({
    user: user._id,
    refreshTokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + env.JWT_REFRESH_DAYS * 86400000),
  });
  return { accessToken, refreshToken };
}

export async function logout(token) {
  if (token) {
    const sess = await Session.findOneAndUpdate(
      { refreshTokenHash: sha256(token) },
      { $set: { revokedAt: new Date() } },
      { new: true }
    );
    if (sess?.user) {
      await User.updateOne({ _id: sess.user }, { $set: { activeSessionId: null } });
    }
  }
}

export async function forgotPassword(email) {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isDeleted: false,
  });
  if (!user) return;
  const rawToken = crypto.randomBytes(24).toString("hex");
  await PasswordReset.create({
    user: user._id,
    tokenHash: sha256(rawToken),
    expiresAt: new Date(Date.now() + 3600000),
  });
}

export async function resetPassword({ token, password }) {
  const record = await PasswordReset.findOne({
    tokenHash: sha256(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!record) throw new ApiError(400, "Reset token is invalid or expired");
  const hashed = await hashPassword(password);
  await User.updateOne(
    { _id: record.user },
    { $set: { password: hashed, passwordChangedAt: new Date(), activeSessionId: null } },
  );
  record.usedAt = new Date();
  await record.save();
}

export async function changePassword({ userId, currentPassword, newPassword }) {
  const user = await User.findById(userId).select("+password");
  if (!user) throw new ApiError(404, "User not found");
  const ok = await comparePassword(currentPassword, user.password);
  if (!ok) throw new ApiError(400, "Current password is incorrect");
  user.password = await hashPassword(newPassword);
  user.passwordChangedAt = new Date();
  user.activeSessionId = null;
  await user.save();
}
