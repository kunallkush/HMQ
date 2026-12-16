import { ensurePlanConfigs, ensureSubscription } from "../services/subscription.service.js";
import Permission from "../models/Permission.model.js";
import Role from "../models/Role.model.js";
import User from "../models/User.model.js";
import SystemSetting from "../models/SystemSetting.model.js";
import { PERMISSIONS, ROLE_PRESETS } from "../constants/permissions.js";
import { hashPassword } from "../utils/password.js";
import { env } from "../config/env.js";
import logger from "../utils/logger.js";

export async function seedHmqSystem() {
  await ensurePlanConfigs();
  await ensureSubscription();

  await Permission.bulkWrite(
    PERMISSIONS.map((name) => ({
      updateOne: { filter: { name }, update: { $setOnInsert: { name, isDeleted: false } }, upsert: true },
    })),
  );

  const allPerms = await Permission.find({ isDeleted: false }).select("_id name").lean();
  const permMap = new Map(allPerms.map((p) => [p.name, p._id]));

  for (const [roleName, permNames] of Object.entries(ROLE_PRESETS)) {
    const permIds = permNames.map((n) => permMap.get(n)).filter(Boolean);
    const existing = await Role.findOne({ name: roleName, isDeleted: false });
    if (!existing) {
      await Role.create({ name: roleName, permissions: permIds });
      logger.info(`[Seeder] Created Role: ${roleName}`);
    } else if (roleName === "Super Admin") {
      existing.permissions = allPerms.map((p) => p._id);
      await existing.save();
    } else if (roleName === "Admin/Owner") {
      existing.permissions = allPerms
        .filter((p) => !p.name.startsWith("saas-provider."))
        .map((p) => p._id);
      await existing.save();
    }
  }

  // 1. Seed Software Provider Master Account (Super Admin)
  const providerRole = await Role.findOne({ name: "Super Admin", isDeleted: false });
  const providerEmail = "provider@techezyhub.com";
  const providerUser = await User.findOne({ email: providerEmail, isDeleted: false });
  if (!providerUser && providerRole) {
    await User.create({
      employeeCode: "SAAS-001",
      role: providerRole._id,
      fullName: "SaaS Product Owner",
      email: providerEmail,
      department: "Platform Governance",
      shift: "General",
      password: await hashPassword("Provider@12345"),
      isActive: true,
    });
    logger.info(`[Seeder] Created Software Provider Super Admin: ${providerEmail}`);
  }

  // 2. Seed Client Factory Owner Account (Admin/Owner)
  const adminRole = await Role.findOne({ name: "Admin/Owner", isDeleted: false });
  const email = (env.SUPER_ADMIN_EMAIL || "admin@hmqshoes.com").toLowerCase();
  const adminUser = await User.findOne({ email, isDeleted: false });
  if (!adminUser && adminRole) {
    await User.create({
      employeeCode: "HMQ-001",
      role: adminRole._id,
      fullName: env.SUPER_ADMIN_NAME || "HMQ Owner Admin",
      email,
      department: "Management",
      shift: "General",
      password: await hashPassword(env.SUPER_ADMIN_PASSWORD || "Admin@12345"),
      isActive: true,
    });
    logger.info(`[Seeder] Created Client Factory Owner: ${email}`);
  }

  const settingExists = await SystemSetting.findOne({ key: "HMQ_FACTORY_RULES" });
  if (!settingExists) {
    await SystemSetting.create({
      key: "HMQ_FACTORY_RULES",
      allowGrnWithoutPo: true,
      valuationMethod: "WEIGHTED_AVG",
      reserveStockOnOrderApproval: false,
      trackDieAsStockItem: false,
      requireDispatchApproval: false,
      requireAdjustmentApproval: true,
      unitConversions: [],
      shifts: [
        { name: "Day", startTime: "08:00", endTime: "20:00", closingCutoffMinutes: 30, closingsPerShift: 1 },
        { name: "Night", startTime: "20:00", endTime: "08:00", closingCutoffMinutes: 30, closingsPerShift: 1 },
      ],
    });
  }
}

if (process.argv[1]?.endsWith("seed.js")) {
  import("../config/db.js").then(async ({ connectDB, disconnectDB }) => {
    await connectDB();
    await seedHmqSystem();
    await disconnectDB();
    process.exit(0);
  });
}
