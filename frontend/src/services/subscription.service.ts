import api from "@/lib/api";

export const subscriptionService = {
  getOverview: async () => {
    const res = await api.get("/subscription/overview");
    return res.data?.data || res.data;
  },
  submitPaymentRequest: async (payload: {
    requestedPlanCode: string;
    billingCycle: "monthly" | "yearly";
    utrNumber: string;
    payerName?: string;
    remarks?: string;
  }) => {
    const res = await api.post("/subscription/payment-request", payload);
    return res.data?.data || res.data;
  },
  getProviderTenants: async () => {
    const res = await api.get("/subscription/provider/tenants");
    return res.data?.data || res.data;
  },
  updatePlanTemplate: async (planCode: string, payload: any) => {
    const res = await api.put(`/subscription/provider/plans/${planCode}`, payload);
    return res.data?.data || res.data;
  },
  createClientTenant: async (payload: any) => {
    const res = await api.post("/subscription/provider/tenants", payload);
    return res.data?.data || res.data;
  },
  updateTenantByProvider: async (tenantId: string, payload: any) => {
    const res = await api.put(`/subscription/provider/tenants/${tenantId}`, payload);
    return res.data?.data || res.data;
  },
  reviewPaymentRequest: async (
    tenantId: string,
    requestId: string,
    payload: { decision: "APPROVED" | "REJECTED"; reviewedNote?: string; validityDays?: number }
  ) => {
    const res = await api.post(
      `/subscription/provider/tenants/${tenantId}/payment-requests/${requestId}/review`,
      payload
    );
    return res.data?.data || res.data;
  },
};
