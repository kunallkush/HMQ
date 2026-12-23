import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonCheckbox,
  CommonDataGrid,
  CommonInput,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const JobCardsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [cards, setCards] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [createOpen, setCreateOpen] = useState(false);
  const [outputCard, setOutputCard] = useState<any | null>(null);
  const [planId, setPlanId] = useState("");
  const [outForm, setOutForm] = useState({ goodQty: 0, rejectQty: 0, wastageQty: 0, wastageReason: "", postOutput: true });

  const loadData = async () => {
    setLoading(true);
    try {
      const [jcRes, pRes] = await Promise.all([
        api.get("/erp/job-cards", { params: { page, limit, search: search || undefined, status: statusFilter || undefined, shift: shiftFilter || undefined, sortBy, sortOrder } }),
        api.get("/erp/production-plans", { params: { limit: 100 } }),
      ]);
      setCards(jcRes.data?.data || []);
      if (jcRes.data?.meta) setMeta(jcRes.data.meta);
      setPlans(pRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, statusFilter, shiftFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "jobCardNumber", sortable: true, title: "Job Card", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.jobCardNumber} /> },
    { key: "order", title: "Order & Sole", width: 210, render: (r) => <div><div className="font-bold">{r.order?.orderNumber}</div><div className="text-[11px] text-[var(--text-muted)]">{r.order?.soleProduct?.name}</div></div> },
    { key: "machine", title: "Machine / Shift", width: 185, render: (r) => `${r.machine?.name} (${r.shift})` },
    { key: "output", title: "Target / Good / Reject / Waste", width: 230, render: (r) => <span>Tgt <strong>{r.targetQty}</strong> | <span className="text-blue-600 font-bold">Good {r.goodQty}</span> | <span className="text-rose-500">Rej {r.rejectQty}</span> | Wst {r.wastageQty}</span> },
    { key: "status", sortable: true, title: "Status", width: 130, render: (r) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${r.status === "Posted" ? "bg-blue-500/15 text-blue-600" : "bg-amber-500/15 text-amber-700"}`}>{r.status}</span> },
    {
      key: "actions", title: "Floor Reading", width: 160, align: "right",
      render: (r) => r.status !== "Posted" && hasPermission("job-cards.edit") ? (
        <button type="button" onClick={() => { setOutputCard(r); setOutForm({ goodQty: r.goodQty || r.targetQty, rejectQty: r.rejectQty || 0, wastageQty: r.wastageQty || 0, wastageReason: r.wastageReason || "", postOutput: true }); }} className={COMMON_UI.pillBtnPrimary}>
          <CheckCircle2 size={13} /> Enter Output
        </button>
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="FLOOR EXECUTION"
        title="Floor Job Cards & Output Entry"
        description="Generate Job Cards from scheduled plans and log good sole output, rejects, and wastage per shift."
        actions={hasPermission("job-cards.create") && <button type="button" onClick={() => setCreateOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Create Job Card</button>}
      />
      <CommonDataGrid gridId="hmq_job_cards" columns={columns} data={cards} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} toolbarExtras={<div className="flex flex-wrap items-center gap-2"><div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Open", "In-Progress", "Shift-Closed", "Posted"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} /></div><div className="w-32"><CommonSelect size="sm" variant="pill" placeholder="Shift" options={["Day", "Night"].map((s) => ({ label: s, value: s }))} value={shiftFilter} onChange={(v) => { setShiftFilter(v || ""); setPage(1); }} /></div></div>} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={createOpen} onClose={() => setCreateOpen(false)} title="Issue Floor Job Card">
        <form onSubmit={async (e) => { e.preventDefault(); if (!planId) return toast.error("Select a production plan"); await api.post("/erp/job-cards", { productionPlan: planId }); toast.success("Job Card generated"); setCreateOpen(false); loadData(); }} className="flex flex-col gap-4">
          <CommonSelect
            label="Approved Production Plan"
            required
            placeholder="Select Plan"
            options={plans.map((p) => ({ label: `${p.planNumber} — ${p.machine?.name}`, value: p._id, badge: `${p.plannedQty} pairs` }))}
            value={planId}
            onChange={(val) => setPlanId(val)}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setCreateOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Generate Job Card</button>
          </div>
        </form>
      </SlideOverDrawer>

      <SlideOverDrawer open={Boolean(outputCard)} onClose={() => setOutputCard(null)} title={`Record Production: ${outputCard?.jobCardNumber}`}>
        <form onSubmit={async (e) => { e.preventDefault(); await api.put(`/erp/job-cards/${outputCard._id}/output`, outForm); toast.success("Production output recorded"); setOutputCard(null); loadData(); }} className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <CommonInput label="Good Pairs" type="number" required value={outForm.goodQty} onChange={(e) => setOutForm({ ...outForm, goodQty: Number(e.target.value) })} />
            <CommonInput label="Rejected Pairs" type="number" value={outForm.rejectQty} onChange={(e) => setOutForm({ ...outForm, rejectQty: Number(e.target.value) })} />
            <CommonInput label="Wastage (KG)" type="number" step="0.1" value={outForm.wastageQty} onChange={(e) => setOutForm({ ...outForm, wastageQty: Number(e.target.value) })} />
          </div>
          <CommonInput label="Wastage / Rejection Reason" value={outForm.wastageReason} onChange={(e) => setOutForm({ ...outForm, wastageReason: e.target.value })} />
          <CommonCheckbox
            checked={outForm.postOutput}
            onChange={(val) => setOutForm({ ...outForm, postOutput: val })}
            label="Post final output to Customer Order & complete Job Card"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setOutputCard(null)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Save & Post Output</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
