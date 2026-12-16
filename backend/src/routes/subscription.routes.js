import { Router } from "express";
import * as subSvc from "../services/subscription.service.js";
import { checkPermission } from "../middlewares/rbac.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/ApiResponse.js";

const r = Router();

r.get(
  "/overview",
  asyncHandler(async (req, res) => {
    const data = await subSvc.getSubscriptionOverview();
    return success(res, "Subscription overview fetched", data);
  })
);

r.post(
  "/payment-request",
  checkPermission("subscription.view"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.submitPaymentRequest(req.body, req);
    return success(res, "Payment verification request submitted to software provider", data, 201);
  })
);

r.get(
  "/provider/tenants",
  checkPermission("saas-provider.view"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.listAllTenantsForProvider();
    return success(res, "Provider tenant registry fetched", data);
  })
);

r.put(
  "/provider/plans/:code",
  checkPermission("saas-provider.edit"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.updatePlanTemplate(req.params.code, req.body, req);
    return success(res, `Plan template ${req.params.code} updated`, data);
  })
);

r.post(
  "/provider/tenants",
  checkPermission("saas-provider.create"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.createClientTenant(req.body, req);
    return success(res, "New client tenant license created", data, 201);
  })
);

r.put(
  "/provider/tenants/:id",
  checkPermission("saas-provider.edit"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.updateTenantByProvider(req.params.id, req.body, req);
    return success(res, "Client subscription & entitlements updated", data);
  })
);

r.post(
  "/provider/tenants/:id/payment-requests/:requestId/review",
  checkPermission("saas-provider.edit"),
  asyncHandler(async (req, res) => {
    const data = await subSvc.reviewPaymentRequest(req.params.id, req.params.requestId, req.body, req);
    return success(res, `Payment request ${req.body.decision}`, data);
  })
);

export default r;
