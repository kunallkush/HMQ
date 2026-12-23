import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonDateInput,
  CommonInput,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const PurchaseOrdersPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ supplier: "", expectedDeliveryDate: "", material: "", orderedQty: 500, rate: 140, remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [poRes, sRes, mRes] = await Promise.all([
        api.get("/inventory/purchase-orders", { params: { page, limit, search: search || undefined, status: statusFilter || undefined, sortBy, sortOrder } }),
        api.get("/inventory/suppliers", { params: { limit: 100 } }),
        api.get("/inventory/raw-materials", { params: { limit: 100 } }),
      ]);
      setOrders(poRes.data?.data || []);
      if (poRes.data?.meta) setMeta(poRes.data.meta);
      setSuppliers(sRes.data?.data || []);
      setMaterials(mRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, statusFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "poNumber", sortable: true, title: "PO Number", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.poNumber} /> },
    { key: "supplier", title: "Supplier", width: 220, render: (r) => <span className="font-bold">{r.supplier?.name}</span> },
    {
      key: "items", title: "Ordered / Received / Pending", width: 260,
      render: (r) => r.items?.map((it: any, idx: number) => (
        <div key={idx} className="text-xs">
          <strong>{it.material?.name}</strong>: Ord {it.orderedQty} | Rec {it.receivedQty} | <span className="text-amber-600 font-bold">Pend {it.pendingQty}</span>
        </div>
      )),
    },
    { key: "totalAmount", sortable: true, title: "PO Value", width: 120, render: (r) => `₹${Number(r.totalAmount || 0).toLocaleString("en-IN")}` },
    { key: "status", sortable: true, title: "Status", width: 150, render: (r) => <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB]/15 text-[#1D4ED8] text-xs font-bold">{r.status}</span> },
    {
      key: "actions", title: "Approval", width: 130, align: "right",
      render: (r) => ["Draft", "Submitted"].includes(r.status) && hasPermission("purchase-orders.approve") ? (
        <button type="button" onClick={async () => { await api.post(`/inventory/purchase-orders/${r._id}/approve`); toast.success("PO Approved"); loadData(); }} className={COMMON_UI.pillBtnPrimary}>
          <CheckCircle2 size={13} /> Approve
        </button>
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="PURCHASE MANAGEMENT"
        title="Purchase Orders (PO)"
        description="Raise raw material POs and monitor ordered, received, pending, short, and excess quantities."
        actions={hasPermission("purchase-orders.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Create PO</button>}
      />
      <CommonDataGrid gridId="hmq_purchase_orders" columns={columns} data={orders} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }}
        onRefresh={loadData}
        sort={{ sortBy, sortOrder, onSortChange: handleSortChange }}
        toolbarExtras={
          <div className="w-44">
            <CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Draft", "Submitted", "Approved", "Partially Received", "Completed", "Cancelled"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} />
          </div>
        }
        pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }}
      />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Create Purchase Order">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.supplier || !form.material || !form.expectedDeliveryDate) {
              return toast.error("Supplier, material, and expected delivery date are required");
            }
            await api.post("/inventory/purchase-orders", {
              supplier: form.supplier,
              expectedDeliveryDate: form.expectedDeliveryDate,
              remarks: form.remarks,
              items: [{ material: form.material, orderedQty: form.orderedQty, rate: form.rate }],
            });
            toast.success("Purchase Order created");
            setDrawerOpen(false);
            loadData();
          }}
          className="flex flex-col gap-4"
        >
          <CommonSelect
            label="Supplier"
            required
            placeholder="Select Supplier"
            options={suppliers.map((s) => ({ label: s.name, value: s._id, badge: s.code }))}
            value={form.supplier}
            onChange={(val) => setForm({ ...form, supplier: val })}
          />
          <CommonSelect
            label="Raw Material"
            required
            placeholder="Select Material"
            options={materials.map((m) => ({ label: m.name, value: m._id, badge: m.code, subLabel: `Stock: ${m.currentStock} ${m.unit}` }))}
            value={form.material}
            onChange={(val) => setForm({ ...form, material: val })}
          />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Ordered Qty" type="number" required value={form.orderedQty} onChange={(e) => setForm({ ...form, orderedQty: Number(e.target.value) })} />
            <CommonInput label="Rate (₹)" type="number" prefixText="₹" required value={form.rate} onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })} />
            <CommonDateInput className="col-span-2" label="Expected Delivery Date" required value={form.expectedDeliveryDate} onChange={(val) => setForm({ ...form, expectedDeliveryDate: val })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Submit PO</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
