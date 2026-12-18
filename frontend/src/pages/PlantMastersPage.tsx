import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  CommonSegmentedTabs,
  CommonSelect,
  ConfirmDialog,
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
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [form, setForm] = useState<any>(INITIAL_FORM);

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setEditing(null);
    setDrawerOpen(false);
  };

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

  const handleEdit = (r: any) => {
    setEditing(r);
    setForm({
      name: r.name || "",
      capacityPerShift: r.capacityPerShift ?? 1200,
      soleType: r.soleType || "EVA Phylon",
      hexCode: r.hexCode || "#111827",
      compatibleProduct: r.compatibleProduct?._id || r.compatibleProduct || "",
      sizeLabel: r.sizeLabel || "6-10",
    });
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/erp/masters/${tab}/${editing._id}`, form);
        toast.success("Master record updated");
      } else {
        await api.post(`/erp/masters/${tab}`, form);
        toast.success("Master record saved");
      }
      resetAndClose();
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save");
    }
  };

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
    ...(hasPermission("masters.edit") || hasPermission("masters.delete")
      ? [{
          key: "actions",
          title: "Actions",
          width: 110,
          align: "right" as const,
          pinned: "right" as const,
          render: (r: any) => (
            <div className="inline-flex items-center gap-1.5">
              {hasPermission("masters.edit") && (
                <button type="button" onClick={() => handleEdit(r)} title="Edit Record" className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer">
                  <Pencil size={14} />
                </button>
              )}
              {hasPermission("masters.delete") && (
                <button type="button" onClick={() => setDeleteTarget(r)} title="Delete Record" className="p-1.5 rounded-full hover:bg-rose-500/10 text-rose-500 cursor-pointer">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ),
        }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="ENGINEERING & PLANT CATALOG"
        title="Machines, Sole Products, Colours & Die/Moulds"
        description="Configure production machinery capacities, sole BOMs, colours, and product-compatible moulds."
        actions={hasPermission("masters.create") && (
          <button type="button" onClick={() => { setEditing(null); setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}>
            <Plus size={15} /> Add Record
          </button>
        )}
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

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title={editing ? `Edit ${tab.toUpperCase()}: ${editing.code}` : `Add ${tab.toUpperCase()}`}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>{editing ? "Update" : "Save"}</button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Master Record"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await api.delete(`/erp/masters/${tab}/${deleteTarget._id}`);
            toast.success("Record deleted");
            setDeleteTarget(null);
            loadData();
          } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to delete record");
          }
        }}
      />
    </div>
  );
};
