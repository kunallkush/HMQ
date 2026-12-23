import React, { useEffect, useState } from "react";
import { Scale } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonSelect,
  CommonTextarea,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateTimeDDMMMYYYY } from "@/utils/dateFormat";

export const StockLedgerPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [ledger, setLedger] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [txnFilter, setTxnFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjForm, setAdjForm] = useState({ materialId: "", physicalQty: 0, reason: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [lRes, mRes] = await Promise.all([
        api.get("/inventory/stock-ledger", { params: { page, limit, search: search || undefined, txnType: txnFilter || undefined, sortBy, sortOrder } }),
        api.get("/inventory/raw-materials", { params: { limit: 100 } }),
      ]);
      setLedger(lRes.data?.data || []);
      if (lRes.data?.meta) setMeta(lRes.data.meta);
      setMaterials(mRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, txnFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "createdAt", sortable: true, title: "Date & Time", width: 165, pinned: true, locked: true, render: (r) => <span className="whitespace-nowrap">{formatDateTimeDDMMMYYYY(r.createdAt)}</span> },
    { key: "material", title: "Raw Material", width: 210, render: (r) => <strong>{r.material?.name} ({r.material?.code})</strong> },
    { key: "txnType", sortable: true, title: "Txn Type", width: 120, render: (r) => <CodePill code={r.txnType} /> },
    { key: "refNumber", sortable: true, title: "Reference", width: 130 },
    { key: "openingBalance", title: "Opening", width: 100 },
    { key: "inQty", sortable: true, title: "Inward (+)", width: 100, render: (r) => r.inQty > 0 ? <span className="text-blue-600 font-bold">+{r.inQty}</span> : "0" },
    { key: "outQty", sortable: true, title: "Outward (-)", width: 100, render: (r) => r.outQty > 0 ? <span className="text-rose-500 font-bold">-{r.outQty}</span> : "0" },
    { key: "closingBalance", sortable: true, title: "Closing Bal", width: 115, render: (r) => <span className="font-extrabold">{r.closingBalance} {r.material?.unit}</span> },
    { key: "remarks", title: "Remarks", width: 250 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="IMMUTABLE AUDIT LEDGER"
        title="Stock Ledger & Physical Adjustment"
        description="Date-wise opening, inward, outward, floor return, and physical count reconciliation."
        actions={hasPermission("stock-ledger.post") && <button type="button" onClick={() => setAdjOpen(true)} className={COMMON_UI.pillBtnPrimary}><Scale size={15} /> Physical Count Adjustment</button>}
      />
      <CommonDataGrid gridId="hmq_stock_ledger" columns={columns} data={ledger} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} toolbarExtras={<div className="w-44"><CommonSelect size="sm" variant="pill" placeholder="All Txn Types" options={["OPENING", "INWARD", "OUTWARD", "RETURN", "ADJUSTMENT", "REVERSAL"].map((t) => ({ label: t, value: t }))} value={txnFilter} onChange={(v) => { setTxnFilter(v || ""); setPage(1); }} /></div>} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={adjOpen} onClose={() => setAdjOpen(false)} title="Physical Stock Count Adjustment">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!adjForm.materialId) return toast.error("Select a material");
            try {
              await api.post("/inventory/stock-adjustments", adjForm);
              toast.success("Physical adjustment posted to ledger");
              setAdjOpen(false);
              loadData();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Adjustment failed");
            }
          }}
          className="flex flex-col gap-4"
        >
          <CommonSelect
            label="Select Material"
            required
            placeholder="Choose Material"
            options={materials.map((m) => ({ label: m.name, value: m._id, badge: `System: ${m.currentStock} ${m.unit}` }))}
            value={adjForm.materialId}
            onChange={(val) => setAdjForm({ ...adjForm, materialId: val })}
          />
          <CommonInput label="Actual Physical Count" type="number" step="0.01" required value={adjForm.physicalQty} onChange={(e) => setAdjForm({ ...adjForm, physicalQty: Number(e.target.value) })} />
          <CommonTextarea label="Mandatory Adjustment Reason" required rows={3} showCount maxLength={300} value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} placeholder="e.g., Monthly physical rack audit variance" />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setAdjOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Post Adjustment</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
