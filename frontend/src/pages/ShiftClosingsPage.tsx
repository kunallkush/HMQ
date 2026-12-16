import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import {
  CodePill,
  CommonCheckbox,
  CommonDataGrid,
  CommonInput,
  CommonRadioGroup,
  CommonSelect,
  CommonTextarea,
  GridColumn,
  PageHeader,
  SlideOverDrawer,
} from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const ShiftClosingsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [closings, setClosings] = useState<any[]>([]);
  const [jobCards, setJobCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ jobCard: "", shiftName: "Day", closingSlot: "Final Shift Close", actualGoodQty: 0, rejectQty: 0, issues: "", isLate: false });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, jcRes] = await Promise.all([
        api.get("/erp/shift-closings", { params: { limit: 100 } }),
        api.get("/erp/job-cards", { params: { limit: 100 } }),
      ]);
      setClosings(cRes.data?.data || []);
      setJobCards(jcRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const columns: GridColumn[] = [
    { key: "closingNumber", title: "Closing ID", width: 145, pinned: true, locked: true, render: (r) => <CodePill code={r.closingNumber} /> },
    { key: "shiftName", title: "Shift & Slot", width: 185, render: (r) => `${r.shiftName} • ${r.closingSlot}` },
    { key: "jobCard", title: "Job Card & Machine", width: 200, render: (r) => `${r.jobCard?.jobCardNumber} (${r.machine?.name})` },
    { key: "qty", title: "Actual Good / Reject / Balance", width: 220, render: (r) => <strong>{r.actualGoodQty} / {r.rejectQty} / Bal {r.balanceQty}</strong> },
    { key: "isLate", title: "Timeliness", width: 130, render: (r) => r.isLate ? <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-xs font-bold">LATE</span> : <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 text-xs font-bold">ON TIME</span> },
    { key: "status", title: "Status", width: 120 },
    {
      key: "actions", title: "Review", width: 120, align: "right",
      render: (r) => r.status === "Submitted" && hasPermission("shift-closings.approve") ? (
        <button type="button" onClick={async () => { await api.post(`/erp/shift-closings/${r._id}/approve`); toast.success("Shift closing approved"); loadData(); }} className={COMMON_UI.pillBtnPrimary}>
          <CheckCircle2 size={12} /> Approve
        </button>
      ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="SHIFT HANDOVER & ALERTS"
        title="Shift Closing & Floor Updates"
        description="Submit shift-end production counts, pending balances, and trigger instant alerts to Production Head if late."
        actions={hasPermission("shift-closings.create") && <button type="button" onClick={() => setDrawerOpen(true)} className={COMMON_UI.pillBtnPrimary}><Plus size={15} /> Submit Shift Closing</button>}
      />
      <CommonDataGrid gridId="hmq_shift_closings" columns={columns} data={closings} loading={loading} onRefresh={loadData} />

      <SlideOverDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Submit Shift Closing Report">
        <form onSubmit={async (e) => { e.preventDefault(); if (!form.jobCard) return toast.error("Select an active Job Card"); await api.post("/erp/shift-closings", form); toast.success("Shift closing submitted"); setDrawerOpen(false); loadData(); }} className="flex flex-col gap-4">
          <CommonSelect
            label="Active Job Card"
            required
            placeholder="Select Job Card"
            options={jobCards.map((j) => ({ label: `${j.jobCardNumber} — ${j.machine?.name}`, value: j._id, badge: `Tgt: ${j.targetQty}` }))}
            value={form.jobCard}
            onChange={(val) => setForm({ ...form, jobCard: val })}
          />
          <CommonRadioGroup
            label="Shift"
            value={form.shiftName}
            onChange={(val) => setForm({ ...form, shiftName: val })}
            options={[
              { label: "Day Shift", value: "Day" },
              { label: "Night Shift", value: "Night" },
            ]}
          />
          <CommonSelect
            label="Closing Checkpoint"
            clearable={false}
            options={[
              { label: "Mid-Shift Update", value: "Mid-Shift Update" },
              { label: "Final Shift Close", value: "Final Shift Close" },
            ]}
            value={form.closingSlot}
            onChange={(val) => setForm({ ...form, closingSlot: val })}
          />
          <div className="grid grid-cols-2 gap-3">
            <CommonInput label="Actual Good Pairs" type="number" required value={form.actualGoodQty} onChange={(e) => setForm({ ...form, actualGoodQty: Number(e.target.value) })} />
            <CommonInput label="Rejected Pairs" type="number" value={form.rejectQty} onChange={(e) => setForm({ ...form, rejectQty: Number(e.target.value) })} />
          </div>
          <CommonTextarea label="Floor Issues / Remarks" rows={2} value={form.issues} onChange={(e) => setForm({ ...form, issues: e.target.value })} />
          <CommonCheckbox
            checked={form.isLate}
            onChange={(val) => setForm({ ...form, isLate: val })}
            label="Mark as Late Submission (Notifies Production Head)"
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className={COMMON_UI.pillBtnGhost}>Cancel</button>
            <button type="submit" className={COMMON_UI.pillBtnPrimary}>Submit Closing</button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
