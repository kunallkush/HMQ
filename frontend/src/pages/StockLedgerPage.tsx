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
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjForm, setAdjForm] = useState({ materialId: "", physicalQty: 0, reason: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [lRes, mRes] = await Promise.all([
        api.get("/inventory/stock-ledger", { params: { limit: 150 } }),
        api.get("/inventory/raw-materials", { params: { limit: 100 } }),
      ]);
      setLedger(lRes.data?.data || []);
      setMaterials(mRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const columns: GridColumn[] = [
    { key: "createdAt", title: "Date & Time", width: 165, pinned: true, locked: true, render: (r) => <span className="whitespace-nowrap">{formatDateTimeDDMMMYYYY(r.createdAt)}</span> },
    { key: "material", title: "Raw Material", width: 210, render: (r) => <strong>{r.material?.name} ({r.material?.code})</strong> },
    { key: "txnType", title: "Txn Type", width: 120, render: (r) => <CodePill code={r.txnType} /> },
    { key: "refNumber", title: "Reference", width: 130 },
    { key: "openingBalance", title: "Opening", width: 100 },
    { key: "inQty", title: "Inward (+)", width: 100, render: (r) => r.inQty > 0 ? <span className="text-blue-600 font-bold">+{r.inQty}</span> : "0" },
    { key: "outQty", title: "Outward (-)", width: 100, render: (r) => r.outQty > 0 ? <span className="text-rose-500 font-bold">-{r.outQty}</span> : "0" },
    { key: "closingBalance", title: "Closing Bal", width: 115, render: (r) => <span className="font-extrabold">{r.closingBalance} {r.material?.unit}</span> },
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
      <CommonDataGrid gridId="hmq_stock_ledger" columns={columns} data={ledger} loading={loading} onRefresh={loadData} />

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
