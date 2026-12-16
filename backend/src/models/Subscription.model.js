import mongoose from "mongoose";
import { schemaOptions } from "./_base.js";

const billingHistorySchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true },
    planCode: { type: String, required: true },
    planName: { type: String, required: true },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "monthly" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    utrNumber: { type: String, default: "" },
    paymentMode: { type: String, default: "UPI QR / Bank Transfer" },
    status: { type: String, enum: ["PAID", "TRIAL", "PENDING", "EXPIRED"], default: "PAID" },
    paidAt: { type: Date, default: Date.now },
    notes: { type: String, default: "" },
  },
  { _id: true }
);

const paymentRequestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true },
    requestedPlanCode: { type: String, enum: ["STARTER", "GROWTH", "ENTERPRISE"], required: true },
    requestedPlanName: { type: String, required: true },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "yearly" },
    amount: { type: Number, required: true },
    utrNumber: { type: String, required: true, trim: true },
    payerName: { type: String, default: "", trim: true },
    remarks: { type: String, default: "", trim: true },
    requestedByEmail: { type: String, default: "" },
    requestedByName: { type: String, default: "" },
    status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING" },
    reviewedNote: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const schema = new mongoose.Schema(
  {
    tenantKey: { type: String, required: true, unique: true, default: "HMQ_PRIMARY_TENANT" },
    isPrimary: { type: Boolean, default: true },
    organizationName: { type: String, default: "HMQ Shoes Venture Pvt. Ltd." },
    clientCode: { type: String, default: "CLT-001" },
    contactPerson: { type: String, default: "Factory Owner" },
    contactEmail: { type: String, default: "admin@hmqshoes.com" },
    contactPhone: { type: String, default: "" },
    city: { type: String, default: "" },
    planCode: {
      type: String,
      enum: ["STARTER", "GROWTH", "ENTERPRISE"],
      default: "ENTERPRISE",
    },
    status: {
      type: String,
      enum: ["ACTIVE", "TRIAL", "PAST_DUE", "SUSPENDED", "EXPIRED"],
      default: "ACTIVE",
    },
    suspensionReason: { type: String, default: "" },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "yearly" },
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: {
      type: Date,
      default: () => new Date(Date.now() + 365 * 86400000),
    },
    autoRenew: { type: Boolean, default: true },
    enabledModuleOverrides: [{ type: String, trim: true }],
    disabledModuleOverrides: [{ type: String, trim: true }],
    customLimits: {
      maxUsers: { type: Number, default: null },
      maxMachines: { type: Number, default: null },
      maxMonthlyOrders: { type: Number, default: null },
      maxRawMaterials: { type: Number, default: null },
    },
    // Provider UPI QR & Payment Collection Info (configured by SaaS Provider / Super Admin)
    providerPaymentConfig: {
      providerName: { type: String, default: "Techezy Hub" },
      upiId: { type: String, default: "7452828495@ptyes" },
      upiPayeeName: { type: String, default: "Kunal Kushwah" },
      qrImageUrl: { type: String, default: "" },
      supportPhone: { type: String, default: "+91-7452828495" },
      supportEmail: { type: String, default: "kunalkuswah7480@gmail.com" },
      paymentInstructions: {
        type: String,
        default: "Scan the UPI QR code or transfer to the UPI ID above. Enter the 12-digit UTR / Reference number after payment for instant verification.",
      },
    },
    paymentRequests: [paymentRequestSchema],
    billingHistory: [billingHistorySchema],
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  schemaOptions
);

export default mongoose.model("Subscription", schema);
