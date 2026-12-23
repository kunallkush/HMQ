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
  ConfirmDialog,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { RowActionButtons } from "@/components/RowActionButtons";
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

const INITIAL_FORM = {
  code: "", name: "", category: "EVA compound", unit: "KG",
  minStock: 100, reorderLevel: 300, maxStock: 2000, currentStock: 0, avgRate: 0, rackLocation: "",
};

export const RawMaterialsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [healthFilter, setHealthFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setEditing(null);
    setDrawerOpen(false);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get("/inventory/raw-materials", { params: { page, limit, search: search || undefined, category: categoryFilter || undefined, stockHealth: healthFilter || undefined, sortBy, sortOrder } });
      setItems(res.data?.data || []);
      if (res.data?.meta) setMeta(res.data.meta);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, [page, limit, search, categoryFilter, healthFilter, sortBy, sortOrder]);

  const handleEdit = (r: any) => {
    setEditing(r);
    setForm({
      code: r.code || "",
      name: r.name || "",
      category: r.category || "EVA compound",
      unit: r.unit || "KG",
      minStock: Number(r.minStock || 0),
      reorderLevel: Number(r.reorderLevel || 0),
      maxStock: Number(r.maxStock || 0),
      currentStock: Number(r.currentStock || 0),
      avgRate: Number(r.avgRate || 0),
      rackLocation: r.rackLocation || "",
    });
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const { currentStock, ...payload } = form;
        await api.put(`/inventory/raw-materials/${editing._id}`, payload);
        toast.success("Raw material updated");
      } else {
        await api.post("/inventory/raw-materials", form);
        toast.success("Raw material added");
      }
      resetAndClose();
      fetchItems();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save raw material");
    }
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
    { key: "code", sortable: true, title: "Material Code", width: 135, pinned: true, locked: true, render: (r) => <CodePill code={r.code} /> },
    { key: "name", sortable: true, title: "Material Name", width: 240, render: (r) => <span className="font-bold">{r.name}</span> },
    { key: "category", sortable: true, title: "Category", width: 150 },
    { key: "currentStock", sortable: true, title: "Available Stock", width: 150, render: (r) => <span className="font-extrabold">{r.currentStock} {r.unit}</span> },
    {
      key: "alertStatus", title: "Stock Health", width: 150,
      render: (r) => {
        if (r.currentStock <= r.minStock) return <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[11px] font-extrabold">CRITICAL STOCK</span>;
        if (r.currentStock <= r.reorderLevel) return <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[11px] font-extrabold">LOW STOCK</span>;
        return <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 text-[11px] font-bold">HEALTHY</span>;
      },
    },
    { key: "minStock", title: "Min / Reorder", width: 140, render: (r) => `${r.minStock} / ${r.reorderLevel}` },
    { key: "avgRate", sortable: true, title: "Avg Rate", width: 110, render: (r) => `₹${r.avgRate}` },
    { key: "rackLocation", sortable: true, title: "Rack", width: 110 },
    ...(hasPermission("raw-materials.edit") || hasPermission("raw-materials.delete")
      ? [{
          key: "actions",
          title: "Actions",
          width: 110,
          align: "right" as const,
          pinned: "right" as const,
          render: (r: any) => (
            <RowActionButtons
              canEdit={hasPermission("raw-materials.edit")}
              canDelete={hasPermission("raw-materials.delete")}
              onEdit={() => handleEdit(r)}
              onDelete={() => setDeleteTarget(r)}
              editTitle="Edit Material"
              deleteTitle="Delete Material"
            />
          ),
        }]
      : []),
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
              <button type="button" onClick={() => { setEditing(null); setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}>
                <Plus size={15} /> Add Material
              </button>
            )}
          </div>
        }
      />

      <CommonDataGrid gridId="hmq_raw_materials" columns={columns} data={items} loading={loading} searchValue={search} onSearchChange={(val) => { setSearch(val); setPage(1); }}
        onRefresh={fetchItems}
        toolbarExtras={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-44">
              <CommonSelect
                size="sm"
                variant="pill"
                placeholder="All Categories"
                options={CATEGORY_OPTIONS}
                value={categoryFilter}
                onChange={(val) => { setCategoryFilter(val || ""); setPage(1); }}
              />
            </div>
            <div className="w-40">
              <CommonSelect
                size="sm"
                variant="pill"
                placeholder="Stock Health"
                options={[
                  { label: "Critical Stock", value: "critical" },
                  { label: "Low Stock", value: "low" },
                  { label: "Healthy", value: "healthy" },
                ]}
                value={healthFilter}
                onChange={(val) => { setHealthFilter(val || ""); setPage(1); }}
              />
            </div>
          </div>
        }
        sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }}
      />

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title={editing ? `Edit Material: ${editing.code}` : "Add Raw Material"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <CommonInput label="Material Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonSelect label="Category" required clearable={false} options={CATEGORY_OPTIONS} value={form.category} onChange={(val) => setForm({ ...form, category: val })} />
            <CommonSelect label="Unit" required clearable={false} options={UNIT_OPTIONS} value={form.unit} onChange={(val) => setForm({ ...form, unit: val })} />
            <CommonInput label="Min Stock (Critical)" type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} />
            <CommonInput label="Reorder Level (Low)" type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} />
            {!editing && (
              <CommonInput label="Opening Stock" type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })} />
            )}
            <CommonInput label="Rate (₹)" type="number" prefixText="₹" value={form.avgRate} onChange={(e) => setForm({ ...form, avgRate: Number(e.target.value) })} />
            <CommonInput containerClassName={editing ? "col-span-2" : "col-span-2"} label="Rack / Location" value={form.rackLocation} onChange={(e) => setForm({ ...form, rackLocation: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={resetAndClose} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>{editing ? "Update Material" : "Save Material"}</button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Raw Material"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? (Materials with positive stock cannot be deleted.)`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await api.delete(`/inventory/raw-materials/${deleteTarget._id}`);
            toast.success("Raw material deleted");
            setDeleteTarget(null);
            fetchItems();
          } catch (err: any) {
            toast.error(err?.response?.data?.message || "Cannot delete material");
          }
        }}
      />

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
