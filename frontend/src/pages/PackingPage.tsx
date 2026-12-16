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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ order: "", jobCard: "", packType: "Carton", packedQty: 200, remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, jcRes] = await Promise.all([
        api.get("/erp/packing", { params: { limit: 100 } }),
        api.get("/erp/customer-orders", { params: { limit: 100 } }),
        api.get("/erp/job-cards", { params: { limit: 100 } }),
      ]);
      setEntries(pRes.data?.data || []);
      setOrders(oRes.data?.data || []);
      setJobCards(jcRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const columns: GridColumn[] = [
    { key: "packNumber", title: "Pack ID", width: 140, pinned: true, locked: true, render: (r) => <CodePill code={r.packNumber} /> },
    { key: "order", title: "Order & Sole", width: 220, render: (r) => <div><div className="font-bold">{r.order?.orderNumber} — {r.order?.customerName}</div><div className="text-[11px] text-[var(--text-muted)]">{r.order?.soleProduct?.name}</div></div> },
    { key: "jobCard", title: "Job Card", width: 140, render: (r) => r.jobCard?.jobCardNumber },
    { key: "packedQty", title: "Packed Pairs & Type", width: 170, render: (r) => <strong>{r.packedQty} Pairs ({r.packType})</strong> },
    { key: "status", title: "Status", width: 130, render: (r) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${r.status === "Posted" ? "bg-blue-500/15 text-blue-600" : "bg-amber-500/15 text-amber-700"}`}>{r.status}</span> },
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
      <CommonDataGrid gridId="hmq_packing" columns={columns} data={entries} loading={loading} onRefresh={loadData} />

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
