import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  FileCheck2,
  Layers,
  PackageCheck,
  Plus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { COMMON_UI } from "@/theme/tokens";

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasModuleAccess, hasPermission } = useAuth();
  const [loading, setLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState<string>("");
  const [summary, setSummary] = useState<any>({
    kpis: {
      totalStockValue: 0,
      lowStockCount: 0,
      criticalStockCount: 0,
      pendingOrderApprovals: 0,
      todayStockIn: 0,
      todayStockOut: 0,
      totalProduced: 0,
      totalRejected: 0,
      totalWastage: 0,
      packingPending: 0,
      finishedGoodsStock: 0,
      dispatchPending: 0,
    },
    machineProduction: [],
    recentMovements: [],
  });

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get("/erp/dashboard/summary");
      if (res.data?.data) {
        setSummary(res.data.data);
        setLastSynced(
          new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const k = summary.kpis;

  // Derived Executive KPIs
  const totalOutputAll = Number(k.totalProduced || 0) + Number(k.totalRejected || 0);
  const qualityYieldPct =
    totalOutputAll > 0
      ? Math.round((Number(k.totalProduced || 0) / totalOutputAll) * 100)
      : 100;
  const netTodayFlow = Number(k.todayStockIn || 0) - Number(k.todayStockOut || 0);

  const totalPlannedMachines = (summary.machineProduction || []).reduce(
    (s: number, m: any) => s + Number(m.planned || 0),
    0
  );
  const totalActualMachines = (summary.machineProduction || []).reduce(
    (s: number, m: any) => s + Number(m.actual || 0),
    0
  );
  const machineAchievementPct =
    totalPlannedMachines > 0
      ? Math.min(100, Math.round((totalActualMachines / totalPlannedMachines) * 100))
      : 0;

  // Permission-Gated Quick Actions
  const quickActions = [
    {
      label: "New Customer Order",
      icon: <Plus size={13} />,
      route: "/customer-orders",
      show: hasModuleAccess("customer-orders") && hasPermission("customer-orders.create"),
      primary: true,
    },
    {
      label: "Stock In (GRN)",
      icon: <Boxes size={13} />,
      route: "/stock-in",
      show: hasModuleAccess("stock-in") && hasPermission("stock-in.create"),
    },
    {
      label: "Issue Material",
      icon: <FileCheck2 size={13} />,
      route: "/stock-out",
      show: hasModuleAccess("stock-out") && hasPermission("stock-out.post"),
    },
    {
      label: "Floor Job Cards",
      icon: <Factory size={13} />,
      route: "/job-cards",
      show: hasModuleAccess("job-cards") && hasPermission("job-cards.view"),
    },
    {
      label: "MIS Reports",
      icon: <BarChart3 size={13} />,
      route: "/reports",
      show: hasModuleAccess("reports") && hasPermission("reports.view"),
    },
  ].filter((a) => a.show);

  const allKpiCards = [
    {
      moduleKey: "raw-materials",
      perm: "raw-materials.view",
      label: "Raw Material Stock Value",
      value: `₹${Number(k.totalStockValue || 0).toLocaleString("en-IN")}`,
      sub: `Today In: +${k.todayStockIn} | Out: -${k.todayStockOut}`,
      badge: `${netTodayFlow >= 0 ? "+" : ""}${netTodayFlow} Net`,
      icon: <Layers size={18} />,
      route: "/raw-materials",
      featured: true,
    },
    {
      moduleKey: "raw-materials",
      perm: "raw-materials.view",
      label: "Low & Critical Stock Alerts",
      value: `${k.criticalStockCount} Critical / ${k.lowStockCount} Low`,
      sub: "Click to inspect reorder items",
      badge: k.criticalStockCount > 0 ? "Action Needed" : "Healthy",
      icon: <ShieldAlert size={18} />,
      route: "/raw-materials",
      danger: k.criticalStockCount > 0,
    },
    {
      moduleKey: "customer-orders",
      perm: "customer-orders.view",
      label: "Pending GM Order Approvals",
      value: String(k.pendingOrderApprovals),
      sub: "Awaiting GM review & RM check",
      badge: k.pendingOrderApprovals > 0 ? "Pending" : "Clear",
      icon: <ClipboardCheck size={18} />,
      route: "/customer-orders",
    },
    {
      moduleKey: "job-cards",
      perm: "job-cards.view",
      label: "Sole Output (Good / Reject)",
      value: `${k.totalProduced} / ${k.totalRejected}`,
      sub: `Wastage: ${k.totalWastage} units`,
      badge: `${qualityYieldPct}% Yield`,
      icon: <Factory size={18} />,
      route: "/job-cards",
    },
    {
      moduleKey: "packing",
      perm: "packing.view",
      label: "Finished Goods Ready",
      value: `${k.finishedGoodsStock} Pairs`,
      sub: `Packing Pending: ${k.packingPending} pairs`,
      badge: "Ready to Ship",
      icon: <PackageCheck size={18} />,
      route: "/packing",
    },
    {
      moduleKey: "dispatch",
      perm: "dispatch.view",
      label: "Dispatch Pending Balance",
      value: `${k.dispatchPending} Pairs`,
      sub: "Approved orders balance to ship",
      badge: k.dispatchPending > 0 ? "Open Balance" : "All Dispatched",
      icon: <Truck size={18} />,
      route: "/dispatch",
    },
  ];

  const kpiCards = allKpiCards.filter(
    (c) => hasModuleAccess(c.moduleKey) && hasPermission(c.perm)
  );

  // Chart Data
  const stockAlertPieData = useMemo(() => {
    const items = [
      { name: "Critical Stock", value: Number(k.criticalStockCount || 0), color: "#F43F5E" },
      { name: "Low Stock", value: Number(k.lowStockCount || 0), color: "#F59E0B" },
    ].filter((d) => d.value > 0);
    if (items.length === 0) {
      return [{ name: "All Healthy", value: 1, color: "#2563EB" }];
    }
    return items;
  }, [k.criticalStockCount, k.lowStockCount]);

  const fulfillmentChartData = useMemo(
    () => [
      { stage: "Good Output", count: Number(k.totalProduced || 0), fill: "#2563EB" },
      { stage: "FG Ready", count: Number(k.finishedGoodsStock || 0), fill: "#0EA5E9" },
      { stage: "Pack Pend.", count: Number(k.packingPending || 0), fill: "#F59E0B" },
      { stage: "Disp. Pend.", count: Number(k.dispatchPending || 0), fill: "#6366F1" },
      { stage: "Rejected", count: Number(k.totalRejected || 0), fill: "#F43F5E" },
    ],
    [k.totalProduced, k.finishedGoodsStock, k.packingPending, k.dispatchPending, k.totalRejected]
  );

  const movementChartData = useMemo(
    () => [
      { label: "Today Inward", qty: Number(k.todayStockIn || 0), fill: "#2563EB" },
      { label: "Today Outward", qty: Number(k.todayStockOut || 0), fill: "#F59E0B" },
    ],
    [k.todayStockIn, k.todayStockOut]
  );

  const showMachineChart = hasModuleAccess("job-cards") && hasPermission("job-cards.view");
  const showLedgerWidget = hasModuleAccess("stock-ledger") && hasPermission("stock-ledger.view");
  const showStockCharts = hasModuleAccess("raw-materials") && hasPermission("raw-materials.view");

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="LIVE COMMAND CENTER"
        title={`Welcome back, ${user?.fullName?.split(" ")[0] || "Operator"}`}
        description={`Real-time manufacturing telemetry, stock alerts & dispatch pipeline${lastSynced ? ` • Last synced at ${lastSynced}` : ""}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {quickActions.slice(0, 2).map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={() => navigate(act.route)}
                className={act.primary ? COMMON_UI.pillBtnPrimary : COMMON_UI.pillBtnGhost}
              >
                {act.icon}
                <span>{act.label}</span>
              </button>
            ))}
            <button type="button" onClick={loadDashboard} className={COMMON_UI.pillBtnGhost}>
              <RefreshCw size={14} className={loading ? "animate-spin text-[#2563EB]" : ""} />
              <span>Sync</span>
            </button>
          </div>
        }
      />

      {/* Secondary Quick Shortcuts Strip */}
      {quickActions.length > 2 && (
        <div className="flex flex-wrap items-center gap-2 -mt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
            Quick Access:
          </span>
          {quickActions.map((act) => (
            <button
              key={act.label}
              type="button"
              onClick={() => navigate(act.route)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#2563EB]/50 hover:bg-[#EFF6FF] dark:hover:bg-[#2563EB]/15 px-3 py-1 text-[11.5px] font-semibold text-[var(--text-secondary)] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-all cursor-pointer"
            >
              {act.icon}
              <span>{act.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* KPI Cards Grid */}
      {kpiCards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {kpiCards.map((c, idx) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              onClick={() => navigate(c.route)}
              className={`group p-5 rounded-[20px] border cursor-pointer transition-all hover:-translate-y-0.5 ${
                c.featured
                  ? "bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] text-white border-transparent shadow-[0_14px_30px_-8px_rgba(37,99,235,0.45)]"
                  : c.danger
                    ? "border-rose-500/40 bg-rose-500/[0.04] hover:bg-rose-500/[0.08]"
                    : COMMON_UI.bentoCard
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span
                    className={`text-xs font-semibold block truncate ${
                      c.featured ? "text-blue-100" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {c.label}
                  </span>
                  <div
                    className={`text-2xl font-heading font-extrabold mt-2 tracking-tight ${
                      c.featured ? "text-white" : "text-[var(--text-primary)]"
                    }`}
                  >
                    {c.value}
                  </div>
                </div>
                <span
                  className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                    c.featured
                      ? "bg-white/20 text-white"
                      : c.danger
                        ? "bg-rose-500/15 text-rose-500"
                        : "bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA]"
                  }`}
                >
                  {c.icon}
                </span>
              </div>

              <div className="mt-3.5 pt-3 border-t border-current/10 flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-medium truncate ${
                    c.featured ? "text-blue-100" : "text-[var(--text-muted)]"
                  }`}
                >
                  {c.sub}
                </span>
                <span
                  className={`text-[10.5px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap ${
                    c.featured
                      ? "bg-white/20 text-white"
                      : c.danger
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        : "bg-[var(--bg-subtle)] text-[#1D4ED8] dark:text-[#60A5FA]"
                  }`}
                >
                  {c.badge}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Executive Health Progress Strip (Yield & Machine Target) */}
      {(showMachineChart || showStockCharts) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`${COMMON_UI.bentoCard} px-5 py-4 flex items-center justify-between gap-4`}>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                <CheckCircle2 size={13} /> Quality Yield Rate
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${qualityYieldPct}%` }}
                  transition={{ duration: 0.6 }}
                  className={`h-full rounded-full ${
                    qualityYieldPct >= 95 ? "bg-[#2563EB]" : qualityYieldPct >= 85 ? "bg-amber-500" : "bg-rose-500"
                  }`}
                />
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1.5 m-0">
                {k.totalProduced} good pairs out of {totalOutputAll} total produced
              </p>
            </div>
            <div className="text-2xl font-heading font-extrabold text-[var(--text-primary)] shrink-0">
              {qualityYieldPct}%
            </div>
          </div>

          <div className={`${COMMON_UI.bentoCard} px-5 py-4 flex items-center justify-between gap-4`}>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                <TrendingUp size={13} /> Machine Target Achievement
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${machineAchievementPct}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0EA5E9]"
                />
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1.5 m-0">
                {totalActualMachines} actual vs {totalPlannedMachines} planned pairs across machines
              </p>
            </div>
            <div className="text-2xl font-heading font-extrabold text-[var(--text-primary)] shrink-0">
              {machineAchievementPct}%
            </div>
          </div>
        </div>
      )}

      {/* Row 1: Fulfillment Pipeline Bar Chart + Stock Alert Donut Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className={`${COMMON_UI.bentoCard} p-5 ${showStockCharts ? "xl:col-span-8" : "xl:col-span-12"}`}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className={COMMON_UI.sectionEyebrow}>ORDER &amp; FLOOR PIPELINE</div>
              <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] mt-0.5 m-0">
                Production, Packing &amp; Dispatch Balance (Pairs)
              </h3>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fulfillmentChartData} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(37,99,235,0.06)" }}
                  contentStyle={{
                    borderRadius: 14,
                    border: "1px solid var(--border-color)",
                    background: "var(--bg-card)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Pairs" radius={[10, 10, 0, 0]}>
                  {fulfillmentChartData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {showStockCharts && (
          <div className={`${COMMON_UI.bentoCard} p-5 xl:col-span-4 flex flex-col`}>
            <div className={COMMON_UI.sectionEyebrow}>INVENTORY ALERTS</div>
            <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] mt-0.5 mb-2">
              Low vs Critical Stock &amp; Daily Flow
            </h3>
            <div className="h-[160px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockAlertPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={4}
                  >
                    {stockAlertPieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border-color)",
                      background: "var(--bg-card)",
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-auto pt-3 border-t border-[var(--border-color)] h-[85px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={movementChartData} layout="vertical" barSize={13}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="label" width={92} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid var(--border-color)",
                      background: "var(--bg-card)",
                      fontSize: 11,
                    }}
                  />
                  <Bar dataKey="qty" name="Qty" radius={[0, 6, 6, 0]}>
                    {movementChartData.map((m, i) => (
                      <Cell key={i} fill={m.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Row 2: Machine-Wise Planned vs Actual + Recent Stock Movements */}
      {(showMachineChart || showLedgerWidget) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {showMachineChart && (
            <div className={`${COMMON_UI.bentoCard} p-5 ${showLedgerWidget ? "xl:col-span-7" : "xl:col-span-12"}`}>
              <div className={COMMON_UI.sectionEyebrow}>FLOOR PERFORMANCE</div>
              <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] mt-0.5 mb-3">
                Machine-Wise Planned vs Actual Sole Production
              </h3>
              <div className="h-[275px] w-full">
                {summary.machineProduction.length === 0 ? (
                  <div className="h-full flex items-center justify-center rounded-2xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-muted)]">
                    Create a Production Plan &amp; Job Card to view machine utilization chart.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.machineProduction}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="machine" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(37,99,235,0.06)" }}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid var(--border-color)",
                          background: "var(--bg-card)",
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="planned" name="Planned Target" fill="#94A3B8" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="actual" name="Good Output" fill="#2563EB" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="reject" name="Rejected" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {showLedgerWidget && (
            <div className={`${COMMON_UI.bentoCard} p-5 ${showMachineChart ? "xl:col-span-5" : "xl:col-span-12"} flex flex-col`}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className={COMMON_UI.sectionEyebrow}>IMMUTABLE LEDGER</div>
                  <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] mt-0.5">
                    Recent Stock Movements
                  </h3>
                </div>
                <button type="button" onClick={() => navigate("/stock-ledger")} className={COMMON_UI.pillBtnGhost}>
                  Full Ledger
                </button>
              </div>
              <div className="flex flex-col gap-2.5 overflow-y-auto max-h-[275px] pr-1">
                {summary.recentMovements.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl border border-dashed border-[var(--border-color)] text-xs text-[var(--text-muted)]">
                    No ledger transactions recorded yet.
                  </div>
                ) : (
                  summary.recentMovements.map((mov: any) => {
                    const isIn = mov.inQty > 0;
                    return (
                      <div
                        key={mov._id}
                        className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-subtle)]/75 hover:bg-[var(--bg-subtle)] border border-[var(--border-color)] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                              isIn ? "bg-blue-500/15 text-blue-600" : "bg-amber-500/15 text-amber-600"
                            }`}
                          >
                            {isIn ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {mov.material?.name} ({mov.txnType})
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              Ref: {mov.refNumber} • Bal: {mov.closingBalance} {mov.material?.unit}
                            </div>
                          </div>
                        </div>
                        <span className={`text-xs font-extrabold whitespace-nowrap ${isIn ? "text-blue-600" : "text-rose-500"}`}>
                          {isIn ? `+${mov.inQty}` : `-${mov.outQty}`} {mov.material?.unit}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};