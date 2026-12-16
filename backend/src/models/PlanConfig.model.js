import mongoose from "mongoose";
import { schemaOptions } from "./_base.js";

const schema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: "", trim: true },
    badge: { type: String, default: "Plan", trim: true },
    monthlyPrice: { type: Number, required: true, min: 0 },
    yearlyPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    isPopular: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 1 },
    limits: {
      maxUsers: { type: Number, default: 5 },
      maxMachines: { type: Number, default: 3 },
      maxMonthlyOrders: { type: Number, default: 150 },
      maxRawMaterials: { type: Number, default: 100 },
      storageMb: { type: Number, default: 1024 },
    },
    allowedModules: [{ type: String, trim: true }],
    features: {
      liveAlerts: { type: Boolean, default: false },
      excelImportExport: { type: Boolean, default: false },
      auditTrail: { type: Boolean, default: false },
      advancedMisReports: { type: Boolean, default: false },
      multiShiftClosing: { type: Boolean, default: false },
      customUserOverrides: { type: Boolean, default: false },
      apiWebhooks: { type: Boolean, default: false },
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  schemaOptions
);

export default mongoose.model("PlanConfig", schema);
