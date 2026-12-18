import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
  ConfirmDialog,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

const INITIAL_FORM = { name: "", contactPerson: "", phone: "", email: "", gstNumber: "", city: "", state: "" };

export const SuppliersPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setEditing(null);
    setDrawerOpen(false);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get("/inventory/suppliers", { params: { limit: 200, search: search || undefined } });
      setItems(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchItems(); }, [search]);

  const handleEdit = (r: any) => {
    setEditing(r);
    setForm({
      name: r.name || "",
      contactPerson: r.contactPerson || "",
      phone: r.phone || "",
      email: r.email || "",
      gstNumber: r.gstNumber || "",
      city: r.city || "",
      state: r.state || "",
    });
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/inventory/suppliers/${editing._id}`, form);
        toast.success("Supplier updated");
      } else {
        await api.post("/inventory/suppliers", form);
        toast.success("Supplier added");
      }
      resetAndClose();
      fetchItems();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to save supplier");
    }
  };

  const columns: GridColumn[] = [
    { key: "code", title: "Supplier Code", width: 140, pinned: true, locked: true, render: (r) => <CodePill code={r.code} /> },
    { key: "name", title: "Supplier Name", width: 240, render: (r) => <span className="font-bold">{r.name}</span> },
    { key: "contactPerson", title: "Contact Person", width: 160 },
    { key: "phone", title: "Phone", width: 140 },
    { key: "gstNumber", title: "GSTIN", width: 160 },
    { key: "city", title: "City / State", width: 160, render: (r) => `${r.city || ""}${r.state ? `, ${r.state}` : ""}` },
    ...(hasPermission("suppliers.edit") || hasPermission("suppliers.delete")
      ? [{
          key: "actions",
          title: "Actions",
          width: 110,
          align: "right" as const,
          pinned: "right" as const,
          render: (r: any) => (
            <div className="inline-flex items-center gap-1.5">
              {hasPermission("suppliers.edit") && (
                <button type="button" onClick={() => handleEdit(r)} title="Edit Supplier" className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[#1D4ED8] dark:text-[#60A5FA] cursor-pointer">
                  <Pencil size={14} />
                </button>
              )}
              {hasPermission("suppliers.delete") && (
                <button type="button" onClick={() => setDeleteTarget(r)} title="Delete Supplier" className="p-1.5 rounded-full hover:bg-rose-500/10 text-rose-500 cursor-pointer">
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
        eyebrow="PROCUREMENT"
        title="Raw Material Suppliers"
        description="Maintain approved vendors for EVA granules, rubber compounds, pigments, and packaging."
        actions={hasPermission("suppliers.create") && (
          <button type="button" onClick={() => { setEditing(null); setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}>
            <Plus size={15} /> Add Supplier
          </button>
        )}
      />
      <CommonDataGrid gridId="hmq_suppliers" columns={columns} data={items} loading={loading} searchValue={search} onSearchChange={setSearch} onRefresh={fetchItems} />

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title={editing ? `Edit Supplier: ${editing.code}` : "Add Supplier"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <CommonInput label="Supplier Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Contact Person" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            <CommonInput label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <CommonInput label="GSTIN" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            <CommonInput label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={resetAndClose} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>{editing ? "Update Supplier" : "Save Supplier"}</button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Supplier"
        description={`Are you sure you want to remove "${deleteTarget?.name}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await api.delete(`/inventory/suppliers/${deleteTarget._id}`);
            toast.success("Supplier deleted");
            setDeleteTarget(null);
            fetchItems();
          } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to delete supplier");
          }
        }}
      />
    </div>
  );
};
