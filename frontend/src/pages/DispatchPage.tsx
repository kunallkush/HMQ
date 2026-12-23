import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateDDMMMYYYY } from "@/utils/dateFormat";

export const DispatchPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("dispatchDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ order: "", dispatchedQty: 200, vehicleNumber: "", transporterName: "", lrNumber: "", remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [dRes, oRes] = await Promise.all([
        api.get("/erp/dispatch", { params: { page, limit, search: search || undefined, status: statusFilter || undefined, sortBy, sortOrder } }),
        api.get("/erp/customer-orders", { params: { status: "Approved", limit: 100 } }),
      ]);
      setDispatches(dRes.data?.data || []);
      if (dRes.data?.meta) setMeta(dRes.data.meta);
      setOrders(oRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, statusFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "dispatchNumber", sortable: true, title: "Dispatch No", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.dispatchNumber} /> },
    { key: "order", title: "Order & Customer", width: 230, render: (r) => <div><div className="font-bold">{r.order?.orderNumber} — {r.customerName}</div><div className="text-[11px] text-[var(--text-muted)]">{r.order?.soleProduct?.name}</div></div> },
    { key: "dispatchedQty", sortable: true, title: "Dispatched Pairs", width: 150, render: (r) => <strong className="text-blue-600">{r.dispatchedQty} Pairs</strong> },
    { key: "transport", title: "Vehicle / LR", width: 200, render: (r) => `${r.vehicleNumber || "—"} ${r.lrNumber ? `(LR: ${r.lrNumber})` : ""}` },
    { key: "dispatchDate", sortable: true, title: "Dispatch Date", width: 140, render: (r) => formatDateDDMMMYYYY(r.dispatchDate) },
    { key: "status", sortable: true, title: "Status", width: 120 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="OUTBOUND LOGISTICS"
        title="Finished Goods Dispatch"
        description="Execute partial or full order dispatches (strictly validated against available finished goods stock and order balance)."
        actions={hasPermission("dispatch.post") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Create & Post Dispatch</button>}
      />
      <CommonDataGrid gridId="hmq_dispatch" columns={columns} data={dispatches} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} toolbarExtras={<div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Submitted", "Posted"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} /></div>} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Post Finished Goods Dispatch">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.order) return toast.error("Select an approved order");
            try {
              await api.post("/erp/dispatch", form);
              toast.success("Dispatch posted & stock reconciled");
              setDrawerOpen(false);
              loadData();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Dispatch blocked");
            }
          }}
          className="flex flex-col gap-4"
        >
          <CommonSelect
            label="Approved Order"
            required
            placeholder="Select Order"
            options={orders.map((o) => ({
              label: `${o.orderNumber} — ${o.customerName}`,
              value: o._id,
              subLabel: `Bal: ${o.qty - o.dispatchedQty} | FG Stock: ${o.soleProduct?.finishedStock || 0}`,
            }))}
            value={form.order}
            onChange={(val) => setForm({ ...form, order: val })}
          />
          <CommonInput label="Dispatch Quantity (Pairs)" type="number" required value={form.dispatchedQty} onChange={(e) => setForm({ ...form, dispatchedQty: Number(e.target.value) })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Vehicle Number" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} />
            <CommonInput label="LR / Bilty No" value={form.lrNumber} onChange={(e) => setForm({ ...form, lrNumber: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Post Dispatch</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
