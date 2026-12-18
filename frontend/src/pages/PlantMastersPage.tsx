import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonSegmentedTabs,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

const INITIAL_FORM: any = { name: "", capacityPerShift: 1200, soleType: "EVA Phylon", hexCode: "#111827", compatibleProduct: "", sizeLabel: "6-10" };

export const PlantMastersPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<"machines" | "sole-products" | "colours" | "die-moulds">("machines");
  const [rows, setRows] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<any>(INITIAL_FORM);
  const resetAndClose = () => { setForm(INITIAL_FORM); setDrawerOpen(false); };

  const loadData = async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([
        api.get(`/erp/masters/${tab}`, { params: { limit: 100 } }),
        api.get("/erp/masters/sole-products", { params: { limit: 100 } }),
      ]);
      setRows(res.data?.data || []);
      setProducts(pRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [tab]);

  const columns: GridColumn[] = [
    { key: "code", title: "Code", width: 140, pinned: true, locked: true, render: (r) => <CodePill code={r.code} /> },
    { key: "name", title: "Name", width: 240, render: (r) => <strong>{r.name}</strong> },
    {
      key: "details", title: "Specifications", width: 280,
      render: (r) => tab === "machines" ? `Shift Capacity: ${r.capacityPerShift} ${r.capacityUnit}`
        : tab === "sole-products" ? `Type: ${r.soleType} | FG Stock: ${r.finishedStock} pairs`
        : tab === "colours" ? `Hex: ${r.hexCode}`
        : `Compatible Sole: ${r.compatibleProduct?.name || "—"} | Size: ${r.sizeLabel}`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="ENGINEERING & PLANT CATALOG"
        title="Machines, Sole Products, Colours & Die/Moulds"
        description="Configure production machinery capacities, sole BOMs, colours, and product-compatible moulds."
        actions={hasPermission("masters.create") && <button type="button" onClick={() => { setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Add Record</button>}
      />

      <div>
        <CommonSegmentedTabs
          id="plant_masters_tabs"
          value={tab}
          onChange={(val) => setTab(val as any)}
          options={[
            { label: "MACHINES", value: "machines" },
            { label: "SOLE PRODUCTS", value: "sole-products" },
            { label: "COLOURS", value: "colours" },
            { label: "DIE MOULDS", value: "die-moulds" },
          ]}
        />
      </div>

      <CommonDataGrid gridId={`hmq_master_${tab}`} columns={columns} data={rows} loading={loading} onRefresh={loadData} />

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title={`Add ${tab.toUpperCase()}`}>
        <form onSubmit={async (e) => { e.preventDefault(); try { await api.post(`/erp/masters/${tab}`, form); toast.success("Master record saved"); resetAndClose(); loadData(); } catch (err: any) { toast.error(err?.response?.data?.message || "Failed to save"); } }} className="flex flex-col gap-4">
          <CommonInput label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          {tab === "machines" && <CommonInput label="Capacity Per Shift (Pairs)" type="number" value={form.capacityPerShift} onChange={(e) => setForm({ ...form, capacityPerShift: Number(e.target.value) })} />}
          {tab === "sole-products" && <CommonInput label="Sole Type" value={form.soleType} onChange={(e) => setForm({ ...form, soleType: e.target.value })} />}
          {tab === "colours" && <CommonInput label="Hex Colour Code" value={form.hexCode} onChange={(e) => setForm({ ...form, hexCode: e.target.value })} />}
          {tab === "die-moulds" && (
            <CommonSelect
              label="Compatible Sole Product"
              required
              placeholder="Select Sole Product"
              options={products.map((p) => ({ label: p.name, value: p._id, badge: p.code }))}
              value={form.compatibleProduct}
              onChange={(val) => setForm({ ...form, compatibleProduct: val })}
            />
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={resetAndClose} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Save</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
