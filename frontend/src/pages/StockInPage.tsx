import React, { useEffect, useState } from "react";
import { CheckCircle2, PackageCheck, Plus, RotateCcw } from "lucide-react";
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

export const StockInPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [grns, setGrns] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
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
  const [form, setForm] = useState({
    poRef: "", supplier: "", invoiceNumber: "", invoiceDate: new Date().toISOString().slice(0, 10),
    material: "", invoiceQty: 500, physicalQty: 500, acceptedQty: 500, damagedQty: 0, rejectedQty: 0, rate: 140, batchNo: "", rackLocation: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [gRes, sRes, poRes, mRes] = await Promise.all([
        api.get("/inventory/stock-in", { params: { page, limit, search: search || undefined, status: statusFilter || undefined, sortBy, sortOrder } }),
        api.get("/inventory/suppliers", { params: { limit: 100 } }),
        api.get("/inventory/purchase-orders", { params: { limit: 100 } }),
        api.get("/inventory/raw-materials", { params: { limit: 100 } }),
      ]);
      setGrns(gRes.data?.data || []);
      if (gRes.data?.meta) setMeta(gRes.data.meta);
      setSuppliers(sRes.data?.data || []);
      setPos(poRes.data?.data || []);
      setMaterials(mRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, statusFilter, sortBy, sortOrder]);

  const handleAction = async (id: string, action: string) => {
    try {
      await api.post(`/inventory/stock-in/${id}/${action}`, { reason: "Store reversal" });
      toast.success(`GRN ${action} completed`);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Action failed");
    }
  };

  const columns: GridColumn[] = [
    { key: "grnNumber", sortable: true, title: "GRN No", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.grnNumber} /> },
    { key: "supplier", title: "Supplier / Invoice", width: 220, render: (r) => <div><div className="font-bold">{r.supplier?.name}</div><div className="text-[11px] text-[var(--text-muted)]">Inv: {r.invoiceNumber} {r.poRef ? `• ${r.poRef.poNumber}` : ""}</div></div> },
    {
      key: "items", title: "Verification (Inv / Phys / Accepted / Dmg)", width: 290,
      render: (r) => r.items?.map((it: any, idx: number) => (
        <div key={idx} className="text-xs">
          <strong>{it.material?.name}</strong>: Inv {it.invoiceQty} | Phys {it.physicalQty} | <span className="text-blue-600 font-bold">Acc {it.acceptedQty}</span> | <span className="text-rose-500">Dmg/Rej {it.damagedQty + it.rejectedQty}</span>
        </div>
      )),
    },
    { key: "status", sortable: true, title: "Workflow Status", width: 145, render: (r) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${r.status === "Posted" ? "bg-blue-500/15 text-blue-600" : "bg-amber-500/15 text-amber-700"}`}>{r.status}</span> },
    {
      key: "actions", title: "Workflow Actions", width: 240, align: "right",
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          {["Draft", "Submitted"].includes(r.status) && hasPermission("stock-in.approve") && (
            <button type="button" onClick={() => handleAction(r._id, "approve")} className={COMMON_UI.pillBtnGhost}><CheckCircle2 size={13} /> Approve</button>
          )}
          {r.status === "Approved" && hasPermission("stock-in.post") && (
            <button type="button" onClick={() => handleAction(r._id, "post")} className={COMMON_UI.pillBtnPrimary}><PackageCheck size={13} /> Post Stock</button>
          )}
          {r.status === "Posted" && hasPermission("stock-in.cancel") && (
            <button type="button" onClick={() => handleAction(r._id, "reverse")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 text-xs font-bold cursor-pointer"><RotateCcw size={12} /> Reverse</button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="INWARD RECEIVING (GRN)"
        title="Stock In — Raw Material Receiving"
        description="Compare invoice vs physical received quantity, segregate accepted vs damaged/rejected material, and post approved usable stock."
        actions={hasPermission("stock-in.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> New Stock In (GRN)</button>}
      />
      <CommonDataGrid gridId="hmq_stock_in" columns={columns} data={grns} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }}
        onRefresh={loadData}
        sort={{ sortBy, sortOrder, onSortChange: handleSortChange }}
        toolbarExtras={
          <div className="w-40">
            <CommonSelect size="sm" variant="pill" placeholder="All Status" options={["Draft", "Submitted", "Approved", "Posted", "Reversed"].map((s) => ({ label: s, value: s }))} value={statusFilter} onChange={(v) => { setStatusFilter(v || ""); setPage(1); }} />
          </div>
        }
        pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }}
      />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Create Stock In (GRN) Entry" maxWidthClass="max-w-2xl">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.supplier || !form.material) return toast.error("Supplier and raw material are required");
            try {
              await api.post("/inventory/stock-in", {
                poRef: form.poRef || null,
                supplier: form.supplier,
                invoiceNumber: form.invoiceNumber,
                invoiceDate: form.invoiceDate,
                status: "Submitted",
                items: [{
                  material: form.material, invoiceQty: form.invoiceQty, physicalQty: form.physicalQty,
                  acceptedQty: form.acceptedQty, damagedQty: form.damagedQty, rejectedQty: form.rejectedQty,
                  rate: form.rate, batchNo: form.batchNo, rackLocation: form.rackLocation,
                }],
              });
              toast.success("GRN saved & submitted for approval");
              setDrawerOpen(false);
              loadData();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Failed to save GRN");
            }
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <CommonSelect
              label="Linked PO (Optional)"
              placeholder="Direct / Without PO"
              options={[{ label: "Direct / Without PO", value: "" }, ...pos.map((p) => ({ label: p.poNumber, value: p._id, subLabel: p.supplier?.name }))]}
              value={form.poRef}
              onChange={(val) => setForm({ ...form, poRef: val })}
            />
            <CommonSelect
              label="Supplier"
              required
              placeholder="Select Supplier"
              options={suppliers.map((s) => ({ label: s.name, value: s._id, badge: s.code }))}
              value={form.supplier}
              onChange={(val) => setForm({ ...form, supplier: val })}
            />
            <CommonInput label="Supplier Invoice No" required value={form.invoiceNumber} onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })} />
            <CommonDateInput label="Invoice Date" required value={form.invoiceDate} onChange={(val) => setForm({ ...form, invoiceDate: val })} />
            <CommonSelect
              className="col-span-2"
              label="Raw Material"
              required
              placeholder="Select Material"
              options={materials.map((m) => ({ label: m.name, value: m._id, badge: m.code }))}
              value={form.material}
              onChange={(val) => setForm({ ...form, material: val })}
            />
            <CommonInput label="Invoice Qty" type="number" required value={form.invoiceQty} onChange={(e) => setForm({ ...form, invoiceQty: Number(e.target.value) })} />
            <CommonInput label="Physical Received Qty" type="number" required value={form.physicalQty} onChange={(e) => setForm({ ...form, physicalQty: Number(e.target.value), acceptedQty: Number(e.target.value) })} />
            <CommonInput label="Accepted Usable Qty" type="number" required value={form.acceptedQty} onChange={(e) => setForm({ ...form, acceptedQty: Number(e.target.value) })} />
            <CommonInput label="Damaged / Rejected Qty" type="number" value={form.damagedQty} onChange={(e) => setForm({ ...form, damagedQty: Number(e.target.value) })} />
            <CommonInput label="Rate (₹)" type="number" prefixText="₹" required value={form.rate} onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })} />
            <CommonInput label="Batch / Lot No" value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Submit GRN</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
