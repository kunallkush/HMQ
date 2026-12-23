import React, { useEffect, useState } from "react";
import { Plus, Undo2 } from "lucide-react";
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

export const StockOutPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [issues, setIssues] = useState<any[]>([]);
  const [jobCards, setJobCards] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ jobCard: "", material: "", issuedQty: 50, batchNo: "", remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [iRes, jcRes, mRes] = await Promise.all([
        api.get("/inventory/stock-out", { params: { page, limit, search: search || undefined, sortBy, sortOrder } }),
        api.get("/erp/job-cards", { params: { limit: 100 } }),
        api.get("/inventory/raw-materials", { params: { limit: 100 } }),
      ]);
      setIssues(iRes.data?.data || []);
      if (iRes.data?.meta) setMeta(iRes.data.meta);
      setJobCards(jcRes.data?.data || []);
      setMaterials(mRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, sortBy, sortOrder]);

  const handleReturn = async (issueId: string, materialId: string) => {
    const qtyStr = window.prompt("Enter unused material return quantity:");
    if (!qtyStr) return;
    try {
      await api.post(`/inventory/stock-out/${issueId}/return`, { materialId, returnQty: Number(qtyStr) });
      toast.success("Unused material returned to store");
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Return failed");
    }
  };

  const columns: GridColumn[] = [
    { key: "issueNumber", sortable: true, title: "Issue No", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.issueNumber} /> },
    { key: "jobCard", title: "Job Card & Machine", width: 210, render: (r) => <div><div className="font-bold">{r.jobCard?.jobCardNumber}</div><div className="text-[11px] text-[var(--text-muted)]">{r.machine?.name}</div></div> },
    {
      key: "items", title: "Issued / Returned / Net Consumed", width: 320,
      render: (r) => r.items?.map((it: any, idx: number) => (
        <div key={idx} className="flex items-center justify-between gap-2 text-xs py-0.5">
          <span><strong>{it.material?.name}</strong>: Iss {it.issuedQty} | Ret {it.returnedQty} | <strong>Used {it.consumedQty} {it.material?.unit}</strong></span>
          {it.issuedQty > it.returnedQty && hasPermission("stock-out.post") && (
            <button type="button" onClick={() => handleReturn(r._id, it.material?._id)} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer">
              <Undo2 size={11} /> Return
            </button>
          )}
        </div>
      )),
    },
    { key: "postedBy", title: "Issued By", width: 140, render: (r) => r.postedBy?.fullName || "Store" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="FLOOR MATERIAL ISSUE"
        title="Stock Out & Unused Return"
        description="Issue raw materials against active Job Cards (negative stock blocked) and track unused floor returns separately."
        actions={hasPermission("stock-out.post") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Issue Material</button>}
      />
      <CommonDataGrid gridId="hmq_stock_out" columns={columns} data={issues} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Issue Raw Material to Job Card">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const selectedJc = jobCards.find((j) => j._id === form.jobCard);
            if (!selectedJc) return toast.error("Select a Job Card");
            if (!form.material) return toast.error("Select a Raw Material");
            try {
              await api.post("/inventory/stock-out", {
                jobCard: selectedJc._id,
                machine: selectedJc.machine?._id,
                remarks: form.remarks,
                items: [{ material: form.material, issuedQty: form.issuedQty, batchNo: form.batchNo }],
              });
              toast.success("Material issued & stock updated");
              setDrawerOpen(false);
              loadData();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Issue failed");
            }
          }}
          className="flex flex-col gap-4"
        >
          <CommonSelect
            label="Job Card"
            required
            placeholder="Select Job Card"
            options={jobCards.map((j) => ({ label: j.jobCardNumber, value: j._id, subLabel: `${j.machine?.name} (${j.order?.orderNumber})` }))}
            value={form.jobCard}
            onChange={(val) => setForm({ ...form, jobCard: val })}
          />
          <CommonSelect
            label="Raw Material (Shows Live Stock)"
            required
            placeholder="Select Material"
            options={materials.map((m) => ({ label: m.name, value: m._id, badge: `Avl: ${m.currentStock} ${m.unit}` }))}
            value={form.material}
            onChange={(val) => setForm({ ...form, material: val })}
          />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Issue Quantity" type="number" step="0.01" required value={form.issuedQty} onChange={(e) => setForm({ ...form, issuedQty: Number(e.target.value) })} />
            <CommonInput label="Batch / Lot" value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Post Material Issue</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
