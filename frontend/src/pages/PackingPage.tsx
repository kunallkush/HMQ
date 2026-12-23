import React, { useEffect, useState } from "react";
import { PackageCheck, Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonRadioGroup,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const PackingPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [jobCards, setJobCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [packTypeFilter, setPackTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ order: "", jobCard: "", packType: "Carton", packedQty: 200, remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, jcRes] = await Promise.all([
        api.get("/erp/packing", { params: { page, limit, search: search || undefined, packType: packTypeFilter || undefined, status: statusFilter || undefined, sortBy, sortOrder } }),
        api.get("/erp/customer-orders", { params: { limit: 100 } }),
        api.get("/erp/job-cards", { params: { limit: 100 } }),
      ]);
      setEntries(pRes.data?.data || []);
      if (pRes.data?.meta) setMeta(pRes.data.meta);
      setOrders(oRes.data?.data || []);
      setJobCards(jcRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, packTypeFilter, statusFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "packNumber", sortable: true, title: "Pack ID", width: 140, pinned: true, locked: true, render: (r) => <CodePill code={r.packNumber} /> },
    { key: "order", title: "Order & Sole", width: 220, render: (r) => <div><div className="font-bold">{r.order?.orderNumber} — {r.order?.customerName}</div><div className="text-[11px] text-[var(--text-muted)]">{r.order?.soleProduct?.name}</div></div> },
    { key: "jobCard", title: "Job Card", width: 140, render: (r) => r.jobCard?.jobCardNumber },
    { key: "packedQty", sortable: true, title: "Packed Pairs & Type", width: 170, render: (r) => <strong>{r.packedQty} Pairs ({r.packType})</strong> },
    { key: "status", sortable: true, title: "Status", width: 130, render: (r) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${r.status === "Posted" ? "bg-blue-500/15 text-blue-600" : "bg-amber-500/15 text-amber-700"}`}>{r.status}</span> },
    {
      key: "actions", title: "FG Stock Approval", width: 180, align: "right",
      render: (r) => r.status !== "Posted" && hasPermission("packing.post") ? (
        <button type="button" onClick={async () => { await api.post(`/erp/packing/${r._id}/post`); toast.success("Finished Goods stock updated"); loadData(); }} className={COMMON_UI.pillBtnPrimary}>
          <PackageCheck size={13} /> Approve & Post FG
        </button>
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="PACKING & FINISHED GOODS"
        title="Packing Entries & FG Stock Update"
        description="Link packed cartons/bags to Job Cards and Orders; posting updates Finished Goods stock for dispatch."
        actions={hasPermission("packing.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> New Packing Entry</button>}
      />
      <CommonDataGrid gridId="hmq_packing" columns={columns} data={entries} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} toolbarExtras={<div className="flex flex-wrap items-center gap-2"><div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="Pack Type" options={["Carton", "Bag", "Bundle"].map((s) => ({ label: s, value: s }))} value={packTypeFilter} onChange={(v) => { setPackTypeFilter(v || ""); setPage(1); }} /></div><div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Submitted", "Posted"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} /></div></div>} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Record Packed Soles">
        <form onSubmit={async (e) => { e.preventDefault(); if (!form.order || !form.jobCard) return toast.error("Select order and source job card"); await api.post("/erp/packing", form); toast.success("Packing entry saved"); setDrawerOpen(false); loadData(); }} className="flex flex-col gap-4">
          <CommonSelect
            label="Customer Order"
            required
            placeholder="Select Order"
            options={orders.map((o) => ({ label: `${o.orderNumber} — ${o.customerName}`, value: o._id, subLabel: `Prod: ${o.producedQty} / Packed: ${o.packedQty}` }))}
            value={form.order}
            onChange={(val) => setForm({ ...form, order: val })}
          />
          <CommonSelect
            label="Source Job Card"
            required
            placeholder="Select Job Card"
            options={jobCards.map((j) => ({ label: j.jobCardNumber, value: j._id, badge: `Good: ${j.goodQty}` }))}
            value={form.jobCard}
            onChange={(val) => setForm({ ...form, jobCard: val })}
          />
          <CommonRadioGroup
            label="Pack Type"
            value={form.packType}
            onChange={(val) => setForm({ ...form, packType: val })}
            options={[
              { label: "Carton", value: "Carton" },
              { label: "Bag", value: "Bag" },
              { label: "Bundle", value: "Bundle" },
            ]}
          />
          <CommonInput label="Packed Pairs" type="number" required value={form.packedQty} onChange={(e) => setForm({ ...form, packedQty: Number(e.target.value) })} />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Submit Packing</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
