import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus, RotateCcw, XCircle } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonDateInput,
  CommonInput,
  CommonRadioGroup,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateDDMMMYYYY } from "@/utils/dateFormat";

export const CustomerOrdersPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [colours, setColours] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: "", customerContact: "", soleProduct: "", colour: "", size: "6-10",
    qty: 500, deliveryDate: "", priority: "Normal", remarks: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [oRes, pRes, cRes] = await Promise.all([
        api.get("/erp/customer-orders", { params: { page, limit, search: search || undefined, status: statusFilter || undefined, priority: priorityFilter || undefined, sortBy, sortOrder } }),
        api.get("/erp/masters/sole-products", { params: { limit: 100 } }),
        api.get("/erp/masters/colours", { params: { limit: 100 } }),
      ]);
      setOrders(oRes.data?.data || []);
      if (oRes.data?.meta) setMeta(oRes.data.meta);
      setProducts(pRes.data?.data || []);
      setColours(cRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, statusFilter, priorityFilter, sortBy, sortOrder]);

  const handleReview = async (id: string, decision: string) => {
    const gmRemarks = decision === "Approved" ? "Approved for production" : window.prompt(`Enter GM remarks for ${decision}:`) || "";
    try {
      await api.post(`/erp/customer-orders/${id}/review`, { decision, gmRemarks });
      toast.success(`Order ${decision}`);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Action failed");
    }
  };

  const columns: GridColumn[] = [
    { key: "orderNumber", sortable: true, title: "Order No", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.orderNumber} /> },
    { key: "customerName", sortable: true, title: "Customer", width: 220, render: (r) => <div><div className="font-bold">{r.customerName}</div><div className="text-[11px] text-[var(--text-muted)]">Due: {formatDateDDMMMYYYY(r.deliveryDate)} • {r.priority}</div></div> },
    { key: "soleProduct", title: "Sole & Colour", width: 200, render: (r) => `${r.soleProduct?.name} (${r.colour?.name})` },
    { key: "qty", sortable: true, title: "Ordered / Prod / Disp", width: 185, render: (r) => <strong>{r.qty} / {r.producedQty} / {r.dispatchedQty}</strong> },
    {
      key: "rmStatus", title: "Raw Material Check", width: 175,
      render: (r) => r.rmStatus?.hasShortage
        ? <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[11px] font-extrabold">RM SHORTAGE</span>
        : <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 text-[11px] font-bold">RM AVAILABLE</span>,
    },
    { key: "status", sortable: true, title: "GM Status", width: 135, render: (r) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${r.status === "Approved" ? "bg-blue-500/15 text-blue-600" : r.status === "Rejected" ? "bg-rose-500/15 text-rose-600" : "bg-amber-500/15 text-amber-700"}`}>{r.status}</span> },
    {
      key: "actions", title: "GM Decision", width: 230, align: "right",
      render: (r) => ["Submitted", "Draft", "Returned"].includes(r.status) && hasPermission("customer-orders.approve") ? (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => handleReview(r._id, "Approved")} className={COMMON_UI.pillBtnPrimary}><CheckCircle2 size={12} /> Approve</button>
          <button type="button" onClick={() => handleReview(r._id, "Returned")} className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 text-xs font-bold cursor-pointer"><RotateCcw size={12} /></button>
          <button type="button" onClick={() => handleReview(r._id, "Rejected")} className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-600 text-xs font-bold cursor-pointer"><XCircle size={12} /></button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="ORDER INTAKE & GM GATEWAY"
        title="Customer Orders & GM Approval"
        description="Verify raw material availability against BOM and obtain GM approval before orders enter machine production planning."
        actions={hasPermission("customer-orders.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> New Customer Order</button>}
      />
      <CommonDataGrid gridId="hmq_customer_orders" columns={columns} data={orders} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }}
        onRefresh={loadData}
        sort={{ sortBy, sortOrder, onSortChange: handleSortChange }}
        toolbarExtras={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Draft", "Submitted", "Approved", "Rejected", "Returned", "Completed"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} /></div>
            <div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="Priority" options={["Normal", "High", "Urgent"].map((p) => ({ label: p, value: p }))} value={priorityFilter} onChange={(v) => { setPriorityFilter(v || ""); setPage(1); }} /></div>
          </div>
        }
        pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }}
      />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Create Customer Sole Order">
        <form onSubmit={async (e) => { e.preventDefault(); if (!form.soleProduct || !form.colour || !form.deliveryDate) return toast.error("Sole product, colour, and delivery date are required"); try { await api.post("/erp/customer-orders", { ...form, status: "Submitted" }); toast.success("Order submitted for GM approval"); setDrawerOpen(false); loadData(); } catch (err: any) { toast.error(err?.response?.data?.message || "Failed to submit order"); } }} className="flex flex-col gap-4">
          <CommonInput label="Customer / Brand Name" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonSelect
              label="Sole Product"
              required
              placeholder="Select Sole"
              options={products.map((p) => ({ label: p.name, value: p._id, badge: p.code }))}
              value={form.soleProduct}
              onChange={(val) => setForm({ ...form, soleProduct: val })}
            />
            <CommonSelect
              label="Colour"
              required
              placeholder="Select Colour"
              options={colours.map((c) => ({ label: c.name, value: c._id }))}
              value={form.colour}
              onChange={(val) => setForm({ ...form, colour: val })}
            />
            <CommonInput label="Quantity (Pairs)" type="number" required value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} />
            <CommonInput label="Size Range" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} />
            <CommonDateInput className="col-span-2" label="Delivery Date" required value={form.deliveryDate} onChange={(val) => setForm({ ...form, deliveryDate: val })} />
          </div>
          <CommonRadioGroup
            label="Order Priority"
            value={form.priority}
            onChange={(val) => setForm({ ...form, priority: val })}
            options={[
              { label: "Normal", value: "Normal" },
              { label: "High", value: "High" },
              { label: "Urgent", value: "Urgent" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Submit for GM Approval</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
