import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonInput,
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
  const [form, setForm] = useState(INITIAL_FORM);
  const resetAndClose = () => { setForm(INITIAL_FORM); setDrawerOpen(false); };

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

  const columns: GridColumn[] = [
    { key: "code", title: "Supplier Code", width: 140, pinned: true, locked: true, render: (r) => <CodePill code={r.code} /> },
    { key: "name", title: "Supplier Name", width: 240, render: (r) => <span className="font-bold">{r.name}</span> },
    { key: "contactPerson", title: "Contact Person", width: 160 },
    { key: "phone", title: "Phone", width: 140 },
    { key: "gstNumber", title: "GSTIN", width: 160 },
    { key: "city", title: "City / State", width: 160, render: (r) => `${r.city || ""} ${r.state ? `, ${r.state}` : ""}` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="PROCUREMENT"
        title="Raw Material Suppliers"
        description="Maintain approved vendors for EVA granules, rubber compounds, pigments, and packaging."
        actions={hasPermission("suppliers.create") && <button type="button" onClick={() => { setForm(INITIAL_FORM); setDrawerOpen(true); }} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Add Supplier</button>}
      />
      <CommonDataGrid gridId="hmq_suppliers" columns={columns} data={items} loading={loading} searchValue={search} onSearchChange={setSearch} onRefresh={fetchItems} />

      <SlideOverDrawer open={drawerOpen} onClose={resetAndClose} title="Add Supplier">
        <form onSubmit={async (e) => { e.preventDefault(); try { await api.post("/inventory/suppliers", form); toast.success("Supplier added"); resetAndClose(); fetchItems(); } catch (err: any) { toast.error(err?.response?.data?.message || "Failed to add supplier"); } }} className="flex flex-col gap-4">
          <CommonInput label="Supplier Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Contact Person" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            <CommonInput label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <CommonInput label="GSTIN" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            <CommonInput label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={resetAndClose} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Save Supplier</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
