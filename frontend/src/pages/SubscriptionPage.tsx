import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle, Check, Clock, Copy, Cpu, Crown, Layers, QrCode, Receipt, Send, Users, ClipboardCheck,
  Maximize2,
  X,
} from "lucide-react";
import { subscriptionService } from "@/services/subscription.service";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { DEFAULT_OFFLINE_QR_SVG } from "@/utils/qrAsset";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonSegmentedTabs,
  CommonTextarea,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
  StatusBadge,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const SubscriptionPage: React.FC = () => {
  const toast = useToast();
  const { refreshSubscription, isProviderSuperAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");

  // UPI QR Payment Drawer State
  const [qrDrawerOpen, setQrDrawerOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [utrNumber, setUtrNumber] = useState("");
  const [payerName, setPayerName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);
  const loadOverview = async () => {
    setLoading(true);
    try {
      const data = await subscriptionService.getOverview();
      setOverview(data);
      if (data?.subscription) {
        setBillingCycle(data.subscription.billingCycle || "yearly");
        refreshSubscription(data.subscription);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load subscription details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const sub = overview?.subscription;
  const usage = overview?.usage;
  const plans = overview?.plans || [];
  const payConfig = sub?.providerPaymentConfig || {};

  const handleOpenPaymentDrawer = (plan: any) => {
    setSelectedPlan(plan);
    setUtrNumber("");
    setPayerName("");
    setRemarks("");
    setQrDrawerOpen(true);
  };

  const handleSubmitPaymentRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!utrNumber.trim() || utrNumber.trim().length < 6) {
      return toast.error("Please enter a valid 12-digit UPI UTR / Reference number");
    }
    setSubmittingUtr(true);
    try {
      const data = await subscriptionService.submitPaymentRequest({
        requestedPlanCode: selectedPlan.code,
        billingCycle,
        utrNumber: utrNumber.trim(),
        payerName: payerName.trim(),
        remarks: remarks.trim(),
      });
      setOverview(data);
      setQrDrawerOpen(false);
      toast.success("Payment UTR submitted! Your plan will activate once verified by Provider.");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to submit payment request");
    } finally {
      setSubmittingUtr(false);
    }
  };

  const usageMeters = usage
    ? [
      { label: "Active User Seats", icon: <Users size={15} />, ...usage.users },
      { label: "Registered Machines", icon: <Cpu size={15} />, ...usage.machines },
      { label: "Monthly Orders", icon: <ClipboardCheck size={15} />, ...usage.monthlyOrders },
      { label: "Raw Material SKUs", icon: <Layers size={15} />, ...usage.rawMaterials },
    ]
    : [];

  const requestColumns: GridColumn[] = [
    { key: "requestNumber", title: "Request ID", width: 150, pinned: true, locked: true, render: (r) => <CodePill code={r.requestNumber} /> },
    { key: "requestedPlanName", title: "Requested Plan", width: 190, render: (r) => <strong>{r.requestedPlanName} ({r.billingCycle})</strong> },
    { key: "amount", title: "Amount", width: 120, render: (r) => <span className="font-mono font-bold">₹{Number(r.amount || 0).toLocaleString("en-IN")}</span> },
    { key: "utrNumber", title: "UPI UTR / Ref", width: 165, render: (r) => <span className="font-mono text-xs">{r.utrNumber}</span> },
    {
      key: "status", title: "Verification Status", width: 155,
      render: (r) => (
        <StatusBadge
          label={r.status}
          tone={r.status === "APPROVED" ? "emerald" : r.status === "REJECTED" ? "rose" : "amber"}
        />
      ),
    },
    { key: "reviewedNote", title: "Provider Remarks", width: 240, render: (r) => r.reviewedNote || "Awaiting provider verification" },
  ];

  const invoiceColumns: GridColumn[] = [
    { key: "invoiceNumber", title: "Invoice No", width: 175, pinned: true, locked: true, render: (r) => <CodePill code={r.invoiceNumber} /> },
    { key: "planName", title: "Subscription Plan", width: 200, render: (r) => <strong>{r.planName}</strong> },
    { key: "billingCycle", title: "Cycle", width: 110, render: (r) => <span className="capitalize font-semibold">{r.billingCycle}</span> },
    { key: "amount", title: "Amount", width: 130, render: (r) => <span className="font-mono font-bold">₹{Number(r.amount || 0).toLocaleString("en-IN")}</span> },
    { key: "utrNumber", title: "UTR / Ref", width: 150, render: (r) => <span className="font-mono text-xs">{r.utrNumber || "—"}</span> },
    { key: "status", title: "Status", width: 120, render: (r) => <StatusBadge label={r.status} tone={r.status === "PAID" ? "emerald" : "amber"} /> },
    { key: "paidAt", title: "Paid Date", width: 140, render: (r) => new Date(r.paidAt).toLocaleDateString("en-IN") },
  ];

  const selectedAmount = selectedPlan
    ? billingCycle === "yearly"
      ? selectedPlan.yearlyPrice
      : selectedPlan.monthlyPrice
    : 0;

  // Dynamic UPI QR URL generated cleanly from Provider UPI ID & selected plan amount
  const upiDeepLink = selectedPlan
    ? `upi://pay?pa=${encodeURIComponent(payConfig.upiId || "7452828495@ptyes")}&pn=${encodeURIComponent(
      payConfig.upiPayeeName || "Techezy Hub"
    )}&am=${selectedAmount}&cu=INR&tn=${encodeURIComponent(`${sub?.clientCode || "ERP"}-${selectedPlan.code}`)}`
    : "";

  const qrSrc =
    payConfig.qrImageUrl && payConfig.qrImageUrl.trim().length > 0
      ? payConfig.qrImageUrl
      : DEFAULT_OFFLINE_QR_SVG;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="LICENSE & BILLING"
        title="Subscription Plan & Usage"
        description="View your active ERP license, resource quotas, and submit UPI QR payment references for plan renewal or upgrade."
        actions={
          <CommonSegmentedTabs
            id="client_billing_cycle"
            value={billingCycle}
            onChange={(v) => setBillingCycle(v as "monthly" | "yearly")}
            options={[
              { label: "Monthly Billing", value: "monthly" },
              { label: "Annual (Save 17%)", value: "yearly" },
            ]}
          />
        }
      />

      {/* Suspended / Expired Warning Banner */}
      {sub?.isExpired && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-rose-500 shrink-0" size={22} />
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Service Paused ({sub.status})
              </div>
              <div className="text-xs text-[var(--text-primary)] mt-0.5">
                {sub.suspensionReason || "Your subscription period has ended or is awaiting payment confirmation. Scan QR below to renew immediately."}
              </div>
            </div>
          </div>
          {plans[0] && (
            <button
              type="button"
              onClick={() => handleOpenPaymentDrawer(plans.find((p: any) => p.code === sub.planCode) || plans[0])}
              className={COMMON_UI.pillBtnPrimary}
            >
              <QrCode size={14} /> Pay & Renew Now
            </button>
          )}
        </div>
      )}

      {/* Active License Summary Card */}
      {sub && (
        <div className={`${COMMON_UI.bentoCard} p-5 flex flex-wrap items-center justify-between gap-4`}>
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
              <Crown size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-heading font-extrabold text-[var(--text-primary)]">
                  {sub.organizationName}
                </span>
                <CodePill code={sub.clientCode || "CLT-001"} />
                <StatusBadge label={sub.status} tone={sub.isExpired ? "rose" : "emerald"} />
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                Active Tier: <strong>{sub.planName}</strong> ({sub.billingCycle}) • Valid until{" "}
                <strong>{new Date(sub.currentPeriodEnd).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</strong>
              </div>
            </div>
          </div>
          {isProviderSuperAdmin && (
            <a href="/provider-console" className={COMMON_UI.pillBtnInk}>
              Open SaaS Provider Console
            </a>
          )}
        </div>
      )}

      {/* Live Quota Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {usageMeters.map((m) => (
          <div key={m.label} className={`${COMMON_UI.bentoCard} p-5`}>
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>{m.label}</span>
              <span className="text-[#2563EB]">{m.icon}</span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="text-xl font-heading font-extrabold text-[var(--text-primary)]">
                {m.used} <span className="text-xs font-medium text-[var(--text-muted)]">/ {m.limit >= 9999 ? "Unlimited" : m.limit}</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">{m.pct}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${m.pct}%` }}
                transition={{ duration: 0.5 }}
                className={`h-full rounded-full ${m.pct >= 90 ? "bg-rose-500" : "bg-[#2563EB]"}`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Plans Showcase with UPI QR Payment Request */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((plan: any) => {
          const isCurrent = sub?.planCode === plan.code && !sub?.isExpired;
          const price = billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
          return (
            <motion.div
              key={plan.code}
              whileHover={{ y: -3 }}
              className={`relative rounded-[24px] border p-6 flex flex-col justify-between transition-all ${isCurrent
                ? "border-[#2563EB] bg-[var(--bg-card)] shadow-[0_14px_34px_-10px_rgba(16,185,129,0.3)] ring-2 ring-[#2563EB]/20"
                : COMMON_UI.bentoCard
                }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/12 px-3 py-1 text-[11px] font-extrabold text-[#1D4ED8] dark:text-[#60A5FA]">
                    <Crown size={12} /> {plan.badge}
                  </span>
                  {isCurrent && <StatusBadge label="CURRENT PLAN" tone="emerald" />}
                </div>
                <h3 className="text-lg font-heading font-extrabold text-[var(--text-primary)] m-0">{plan.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{plan.tagline}</p>

                <div className="mt-4 pb-4 border-b border-[var(--border-color)] flex items-baseline gap-1.5">
                  <span className="text-2xl font-heading font-extrabold text-[var(--text-primary)]">
                    ₹{Number(price).toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">/ {billingCycle === "yearly" ? "year" : "month"}</span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-[var(--text-secondary)] list-none p-0">
                  <li className="flex items-center gap-2"><Check size={14} className="text-[#2563EB]" /> Up to <strong>{plan.limits.maxUsers >= 9999 ? "Unlimited" : plan.limits.maxUsers}</strong> Active Users</li>
                  <li className="flex items-center gap-2"><Check size={14} className="text-[#2563EB]" /> Up to <strong>{plan.limits.maxMachines >= 9999 ? "Unlimited" : plan.limits.maxMachines}</strong> Machines</li>
                  <li className="flex items-center gap-2"><Check size={14} className="text-[#2563EB]" /> <strong>{plan.allowedModules.length}</strong> ERP Modules Included</li>
                  <li className="flex items-center gap-2"><Check size={14} className="text-[#2563EB]" /> {plan.features.auditTrail ? "Forensic Security Audit Trail" : "Standard Operational Logs"}</li>
                </ul>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => handleOpenPaymentDrawer(plan)}
                  className={isCurrent ? `${COMMON_UI.pillBtnGhost} w-full py-2.5` : `${COMMON_UI.pillBtnPrimary} w-full py-2.5`}
                >
                  <QrCode size={14} />
                  <span>{isCurrent ? "Renew via UPI QR" : `Upgrade to ${plan.name}`}</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Submitted Payment Verification Requests */}
      {(sub?.paymentRequests || []).length > 0 && (
        <div className={`${COMMON_UI.bentoCard} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-amber-500" />
            <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] m-0">
              Payment Verification Requests
            </h3>
          </div>
          <CommonDataGrid
            gridId="hmq_client_pay_requests"
            rowKey="requestNumber"
            columns={requestColumns}
            data={sub?.paymentRequests || []}
            loading={loading}
            tableHeight="230px"
          />
        </div>
      )}

      {/* Paid Invoices History */}
      <div className={`${COMMON_UI.bentoCard} p-6`}>
        <div className="flex items-center gap-2 mb-4">
          <Receipt size={16} className="text-[#2563EB]" />
          <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] m-0">
            Verified Invoices & Payment History
          </h3>
        </div>
        <CommonDataGrid
          gridId="hmq_subscription_invoices"
          rowKey="invoiceNumber"
          columns={invoiceColumns}
          data={sub?.billingHistory || []}
          loading={loading}
          tableHeight="260px"
        />
      </div>

      {/* UPI QR Scanner & UTR Submission Drawer */}
      <SlideOverDrawer
        open={qrDrawerOpen}
        onClose={() => setQrDrawerOpen(false)}
        title={`Pay via UPI QR — ${selectedPlan?.name || ""}`}
        subtitle={`Amount Payable: ₹${Number(selectedAmount).toLocaleString("en-IN")} (${billingCycle})`}
        icon={<QrCode size={18} />}
      >
        <form onSubmit={handleSubmitPaymentRequest} className="flex flex-col gap-4">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col items-center text-center">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              {payConfig.providerName || "Software Provider Official QR"}
            </span>
            <div
              onClick={() => setQrZoomOpen(true)}
              title="Click to enlarge QR code"
              className="group relative my-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-sm cursor-zoom-in transition-transform hover:scale-[1.02]"
            >
              <img
                src={qrSrc}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_OFFLINE_QR_SVG; }}
                alt="Provider UPI QR Scanner"
                className="w-44 h-44 object-contain rounded-lg"
              />
              <span className="mt-2 inline-flex items-center justify-center gap-1 rounded-full bg-slate-900/85 text-white px-2.5 py-1 text-[10px] font-bold">
                <Maximize2 size={11} /> Click to Enlarge QR
              </span>
            </div>
            <div className="text-lg font-heading font-extrabold text-[var(--text-primary)]">
              ₹{Number(selectedAmount).toLocaleString("en-IN")}
            </div>
            <div className="mt-1.5 inline-flex items-center gap-2 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-3 py-1 text-xs font-mono font-bold">
              <span>{payConfig.upiId || "7452828495@ptyes"}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(payConfig.upiId || "7452828495@ptyes");
                  setCopiedUpi(true);
                  setTimeout(() => setCopiedUpi(false), 1800);
                }}
                className="text-[#2563EB] cursor-pointer"
                title="Copy UPI ID"
              >
                {copiedUpi ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-2.5 m-0 leading-relaxed">
              {payConfig.paymentInstructions}
            </p>
          </div>

          <CommonInput
            label="12-Digit UPI UTR / Reference Number"
            required
            placeholder="e.g. 435198234512"
            value={utrNumber}
            onChange={(e) => setUtrNumber(e.target.value)}
          />
          <CommonInput
            label="Payer / Account Holder Name"
            placeholder="e.g. HMQ Shoes Venture Pvt Ltd"
            value={payerName}
            onChange={(e) => setPayerName(e.target.value)}
          />
          <CommonTextarea
            label="Payment Note (Optional)"
            rows={2}
            placeholder="Paid via GPay / PhonePe / NEFT..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setQrDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>
              Cancel
            </button>
            <button type="submit" disabled={submittingUtr} className={COMMON_UI.pillBtnPrimary}>
              <Send size={14} />
              <span>{submittingUtr ? "Submitting..." : "Submit Payment for Approval"}</span>
            </button>
          </div>
        </form>
      </SlideOverDrawer>
      {qrZoomOpen && (
        <div
          onClick={() => setQrZoomOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setQrZoomOpen(false)}
              className="absolute top-3.5 right-3.5 h-8 w-8 rounded-full bg-[var(--bg-subtle)] hover:bg-rose-500/15 hover:text-rose-500 flex items-center justify-center cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
              {payConfig.providerName || "Techezy Hub"}
            </div>
            <div className="text-lg font-heading font-extrabold text-[var(--text-primary)] mt-0.5">
              Pay ₹{Number(selectedAmount).toLocaleString("en-IN")}
            </div>

            <div className="my-4 p-4 rounded-2xl bg-white border border-slate-200 inline-block shadow-md">
              <img
                src={qrSrc}
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = DEFAULT_OFFLINE_QR_SVG; }}
                alt="Full Size UPI QR"
                className="w-72 h-72 sm:w-80 sm:h-80 object-contain"
              />
            </div>

            <div className="text-xs font-mono font-bold text-[var(--text-secondary)]">
              UPI ID: {payConfig.upiId || "techezyhub@upi"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
