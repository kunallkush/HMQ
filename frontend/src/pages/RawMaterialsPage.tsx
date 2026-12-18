import React, { useEffect, useState } from "react";
import { Download, Plus, Upload } from "lucide-react";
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
import { CommonImportModal } from "@/components/CommonImportModal";

const CATEGORY_OPTIONS = [
  { label: "EVA compound", value: "EVA compound" },
  { label: "Rubber compound", value: "rubber compound" },
  { label: "Chemical", value: "chemical" },
  { label: "Pigment / Colour", value: "pigment/colour" },
  { label: "Packing material", value: "packing material" },
  { label: "Feed / Other", value: "feed/other" },
];

const UNIT_OPTIONS = [
  { label: "KG", value: "KG" },
  { label: "Gram", value: "gram" },
  { label: "Bag", value: "bag" },
  { label: "Drum", value: "drum" },
  { label: "Packet", value: "packet" },
];

const INITIAL_FORM = { code: "", name: "", category: "EVA compound", unit: "KG", minStock: 100, reorderLevel: 300, maxStock: 2000, currentStock: 0, avgRate: 0, rackLocation: "" };

export const RawMaterialsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const resetAndClose = () => { setForm(INITIAL_FORM); setDrawerOpen(false); };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get("/inventory/raw-materials", { params: { limit: 200, search: search || undefined } });
      setItems(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, [search]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await api.post("/inventory/raw-materials/import", fd);
      toast.success(`Imported ${res.data?.data?.inserted || 0} materials`);
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Import failed");
    }
    e.target.value = "";
  };

  const handleExport = async () => {
    const res = await api.get("/erp/reports/export/stock-summary", { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement("a");
    a.href = url;
    a.download = "HMQ_Raw_Material_Stock.xlsx";
    a.click();
  };

  const columns: GridColumn[] = [
    { key: "code", title: "Material Code", width: 135, pinned: true, locked: true, render: (r) => <CodePill code={r.code} /> },
    { key: "name", title: "Material Name", width: 240, render: (r) => <span className="font-bold">{r.name}</span> },
    { key: "category", title: "Category", width: 150 },
    { key: "currentStock", title: "Available Stock", width: 150, render: (r) => <span className="font-extrabold">{r.currentStock} {r.unit}</span> },
    {
      key: "alertStatus", title: "Stock Health", width: 150,
      render: (r) => {
        if (r.currentStock <= r.minStock) return <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[11px] font-extrabold">CRITICAL STOCK</span>;
        if (r.currentStock <= r.reorderLevel) return <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[11px] font-extrabold">LOW STOCK</span>;
        return <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 text-[11px] font-bold">HEALTHY</span>;
      },
    },
    { key: "minStock", title: "Min / Reorder", width: 140, render: (r) => `${r.minStock} / ${r.reorderLevel}` },
    { key: "avgRate", title: "Avg Rate", width: 110, render: (r) => `₹${r.avgRate}` },
    { key: "rackLocation", title: "Rack", width: 110 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="INVENTORY MASTER"
        title="Raw Material Master & Stock Alerts"
        description="Manage EVA compounds, rubber, chemicals, pigments, and packing materials with automatic Low & Critical stock alerts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {hasPermission("raw-materials.import") && (
              <button type="button" onClick={() => setImportOpen(true)} className={COMMON_UI.pillBtnGhost}>
                <Upload size={14} className="text-[#2563EB]" />
                <span>Import Excel/CSV</span>
              </button>
            )}
            {hasPermission("raw-materials.export") && (
              <button type="button" onClick={handleExport} className={COMMON_UI.pillBtnGhost}><Download size={14} /> Export</button>
            )}
            {hasPermission("raw-materials.create") && (
              <button type="button" onClick={() => { setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Add Material</button>
            )}
          </div>
        }
      />

      <CommonDataGrid gridId="hmq_raw_materials" columns={columns} data={items} loading={loading} searchValue={search} onSearchChange={setSearch} onRefresh={fetchItems} />

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title="Add Raw Material">
        <form onSubmit={async (e) => { e.preventDefault(); try { await api.post("/inventory/raw-materials", form); toast.success("Added"); resetAndClose(); fetchItems(); } catch (err: any) { toast.error(err?.response?.data?.message || "Failed to add"); } }} className="flex flex-col gap-4">
          <CommonInput label="Material Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonSelect label="Category" required clearable={false} options={CATEGORY_OPTIONS} value={form.category} onChange={(val) => setForm({ ...form, category: val })} />
            <CommonSelect label="Unit" required clearable={false} options={UNIT_OPTIONS} value={form.unit} onChange={(val) => setForm({ ...form, unit: val })} />
            <CommonInput label="Min Stock (Critical)" type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} />
            <CommonInput label="Reorder Level (Low)" type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} />
            <CommonInput label="Opening Stock" type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })} />
            <CommonInput label="Rate (₹)" type="number" prefixText="₹" value={form.avgRate} onChange={(e) => setForm({ ...form, avgRate: Number(e.target.value) })} />
            <CommonInput containerClassName="col-span-2" label="Rack / Location" value={form.rackLocation} onChange={(e) => setForm({ ...form, rackLocation: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={resetAndClose} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Save Material</button>
          </div>
        </form>
      </SlideOverDrawer>

      <CommonImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Raw Materials (Excel / CSV)"
        importUrl="/inventory/raw-materials/import"
        templateUrl="/inventory/raw-materials/import/template"
        historyUrl="/inventory/raw-materials/import/history"
        errorDownloadUrlBuilder={(id) => `/inventory/raw-materials/import/${id}/errors`}
        onSuccess={() => fetchItems()}
      />
    </div>
  );
};