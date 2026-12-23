import React, { useEffect, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonDataGrid,
  CommonDateInput,
  CommonInput,
  CommonRadioGroup,
  CommonSelect,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateDDMMMYYYY } from "@/utils/dateFormat";

export const ProductionPlansPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [approvedOrders, setApprovedOrders] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [dies, setDies] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("planDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 1 });
  const handleSortChange = (key: string) => { if (sortBy === key) setSortOrder((o) => (o === "asc" ? "desc" : "asc")); else { setSortBy(key); setSortOrder("asc"); } setPage(1); };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ order: "", machine: "", dieMould: "", planDate: new Date().toISOString().slice(0, 10), shift: "Day", plannedQty: 500, remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, mRes, dRes] = await Promise.all([
        api.get("/erp/production-plans", { params: { page, limit, search: search || undefined, shift: shiftFilter || undefined, sortBy, sortOrder } }),
        api.get("/erp/customer-orders", { params: { status: "Approved", limit: 100 } }),
        api.get("/erp/masters/machines", { params: { limit: 100 } }),
        api.get("/erp/masters/die-moulds", { params: { limit: 100 } }),
      ]);
      setPlans(pRes.data?.data || []);
      if (pRes.data?.meta) setMeta(pRes.data.meta);
      setApprovedOrders(oRes.data?.data || []);
      setMachines(mRes.data?.data || []);
      setDies(dRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [page, limit, search, shiftFilter, sortBy, sortOrder]);

  const columns: GridColumn[] = [
    { key: "planNumber", sortable: true, title: "Plan No", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.planNumber} /> },
    { key: "order", title: "Approved Order", width: 210, render: (r) => <div><div className="font-bold">{r.order?.orderNumber} — {r.order?.customerName}</div><div className="text-[11px] text-[var(--text-muted)]">{r.order?.soleProduct?.name}</div></div> },
    { key: "machine", title: "Machine & Die", width: 210, render: (r) => `${r.machine?.name} • ${r.dieMould?.code}` },
    { key: "planDate", sortable: true, title: "Date & Shift", width: 160, render: (r) => `${formatDateDDMMMYYYY(r.planDate)} (${r.shift})` },
    { key: "plannedQty", sortable: true, title: "Planned Pairs", width: 130, render: (r) => <strong>{r.plannedQty} Pairs</strong> },
    {
      key: "capacityWarning", title: "Capacity Check", width: 220,
      render: (r) => r.capacityWarning
        ? <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600"><AlertTriangle size={13} /> Overload Warning</span>
        : <span className="text-xs font-semibold text-blue-600">Within Shift Capacity</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="PRODUCTION HEAD SCHEDULER"
        title="Machine & Shift Production Planning"
        description="Assign GM-approved customer orders to injection machines, compatible die/moulds, and shifts with automatic capacity overload alerts."
        actions={hasPermission("production-plans.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Schedule Production Plan</button>}
      />
      <CommonDataGrid gridId="hmq_production_plans" columns={columns} data={plans} loading={loading} searchValue={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} onRefresh={loadData} sort={{ sortBy, sortOrder, onSortChange: handleSortChange }} toolbarExtras={<div className="w-36"><CommonSelect size="sm" variant="pill" placeholder="All Shifts" options={["Day", "Night"].map((s) => ({ label: s, value: s }))} value={shiftFilter} onChange={(v) => { setShiftFilter(v || ""); setPage(1); }} /></div>} pagination={{ meta, onPageChange: setPage, onLimitChange: (l) => { setLimit(l); setPage(1); }, pageSizeOptions: [10, 20, 50, 100] }} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Schedule Approved Order on Machine">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.order || !form.machine || !form.dieMould) return toast.error("Order, machine, and die/mould are required");
            try {
              const res = await api.post("/erp/production-plans", form);
              if (res.data?.data?.capacityWarning) toast.warning(res.data.data.capacityWarning);
              else toast.success("Production plan scheduled");
              setDrawerOpen(false);
              loadData();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Failed to schedule");
            }
          }}
          className="flex flex-col gap-4"
        >
          <CommonSelect
            label="GM-Approved Order"
            required
            placeholder="Select Approved Order"
            options={approvedOrders.map((o) => ({ label: `${o.orderNumber} — ${o.soleProduct?.name}`, value: o._id, badge: `${o.qty} pairs` }))}
            value={form.order}
            onChange={(val) => setForm({ ...form, order: val })}
          />
          <CommonSelect
            label="Machine"
            required
            placeholder="Select Machine"
            options={machines.map((m) => ({ label: m.name, value: m._id, badge: `Cap: ${m.capacityPerShift} ${m.capacityUnit}/shift` }))}
            value={form.machine}
            onChange={(val) => setForm({ ...form, machine: val })}
          />
          <CommonSelect
            label="Compatible Die / Mould"
            required
            placeholder="Select Die/Mould"
            options={dies.map((d) => ({ label: `${d.code} — ${d.name}`, value: d._id, subLabel: d.compatibleProduct?.name }))}
            value={form.dieMould}
            onChange={(val) => setForm({ ...form, dieMould: val })}
          />
          <div className="grid grid-cols-2 gap-3">
            <CommonDateInput label="Date" required value={form.planDate} onChange={(val) => setForm({ ...form, planDate: val })} />
            <CommonInput label="Planned Pairs" type="number" required value={form.plannedQty} onChange={(e) => setForm({ ...form, plannedQty: Number(e.target.value) })} />
          </div>
          <CommonRadioGroup
            label="Shift"
            required
            value={form.shift}
            onChange={(val) => setForm({ ...form, shift: val })}
            options={[
              { label: "Day Shift", value: "Day" },
              { label: "Night Shift", value: "Night" },
            ]}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Save Plan</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
