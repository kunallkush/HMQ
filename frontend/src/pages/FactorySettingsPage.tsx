import React, { useEffect, useState } from "react";
import { Save, Clock, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { CommonRadioGroup, CommonSwitch, PageHeader } from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

interface ShiftConfig {
  name: string;
  startTime: string;
  endTime: string;
  closingCutoffMinutes: number;
  closingsPerShift?: number;
}

const DEFAULT_SHIFTS: ShiftConfig[] = [
  { name: "Day", startTime: "08:00", endTime: "20:00", closingCutoffMinutes: 30, closingsPerShift: 1 },
  { name: "Night", startTime: "20:00", endTime: "08:00", closingCutoffMinutes: 30, closingsPerShift: 1 },
];

export const FactorySettingsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission("settings.edit");
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<any>({
    allowGrnWithoutPo: true,
    valuationMethod: "WEIGHTED_AVG",
    reserveStockOnOrderApproval: false,
    trackDieAsStockItem: false,
    requireDispatchApproval: false,
    requireAdjustmentApproval: true,
    shifts: DEFAULT_SHIFTS,
  });

  useEffect(() => {
    api.get("/erp/settings").then((res) => {
      const data = res.data?.data;
      if (data) {
        setRules({
          ...data,
          shifts: Array.isArray(data.shifts) && data.shifts.length > 0 ? data.shifts : DEFAULT_SHIFTS,
        });
      }
    });
  }, []);

  const updateShift = (idx: number, field: keyof ShiftConfig, value: string | number) => {
    setRules((prev: any) => ({
      ...prev,
      shifts: (prev.shifts || DEFAULT_SHIFTS).map((s: ShiftConfig, i: number) =>
        i === idx ? { ...s, [field]: value } : s
      ),
    }));
  };

  const saveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await api.put("/erp/settings", rules);
      toast.success("HMQ Factory policy rules & shifts updated");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update factory rules");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="OWNER GOVERNANCE"
        title="Factory Policy & Owner Confirmation Rules"
        description="Configure PO requirements, stock valuation method, shift timings, and approval gates."
        actions={canEdit && (
          <button
            type="button"
            disabled={saving}
            onClick={() => saveSettings()}
            className={COMMON_UI.pillBtnPrimary}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? "Saving..." : "Save Factory Rules"}</span>
          </button>
        )}
      />
      <form onSubmit={saveSettings} className={`${COMMON_UI.bentoCard} p-5 sm:p-6 max-w-4xl flex flex-col gap-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
            <CommonSwitch
              disabled={!canEdit}
              checked={Boolean(rules.allowGrnWithoutPo)}
              onChange={(val) => setRules({ ...rules, allowGrnWithoutPo: val })}
              label="Allow Stock In (GRN) without PO"
              description="Permits direct inward receiving entries when no PO is linked"
            />
          </div>
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
            <CommonSwitch
              disabled={!canEdit}
              checked={Boolean(rules.reserveStockOnOrderApproval)}
              onChange={(val) => setRules({ ...rules, reserveStockOnOrderApproval: val })}
              label="Auto-Reserve Stock on GM Approval"
              description="Allocates BOM raw materials immediately upon GM sign-off"
            />
          </div>
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
            <CommonSwitch
              disabled={!canEdit}
              checked={Boolean(rules.trackDieAsStockItem)}
              onChange={(val) => setRules({ ...rules, trackDieAsStockItem: val })}
              label="Track Die/Moulds as Stock Items"
              description="Maintain stock quantities alongside master catalog compatibility"
            />
          </div>
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
            <CommonSwitch
              disabled={!canEdit}
              checked={Boolean(rules.requireAdjustmentApproval)}
              onChange={(val) => setRules({ ...rules, requireAdjustmentApproval: val })}
              label="Require Adjustment Approval"
              description="Physical stock variance entries need owner approval"
            />
          </div>
        </div>

        <CommonRadioGroup
          disabled={!canEdit}
          label="Inventory Valuation Method"
          layout="cards"
          value={rules.valuationMethod}
          onChange={(val) => setRules({ ...rules, valuationMethod: val })}
          options={[
            { label: "Weighted Average Rate", value: "WEIGHTED_AVG", description: "Recalculates moving average cost on every GRN post" },
            { label: "First-In First-Out (FIFO)", value: "FIFO", description: "Values stock consumption using oldest batch rates first" },
          ]}
        />

        <div className="pt-4 border-t border-[var(--border-color)]">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA] mb-1">
            <Clock size={14} /> Shift Timings &amp; Closing Cutoff
          </div>
          <p className="text-xs text-[var(--text-secondary)] mb-3.5">
            Configure factory shift hours and allowed grace minutes after shift end for closing reports.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(rules.shifts || DEFAULT_SHIFTS).map((shift: ShiftConfig, idx: number) => (
              <div
                key={shift.name}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 p-4 space-y-3"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  {shift.name} Shift
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Start Time
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={shift.startTime}
                      onChange={(e) => updateShift(idx, "startTime", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    End Time
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={shift.endTime}
                      onChange={(e) => updateShift(idx, "endTime", e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Cutoff (min)
                    <input
                      type="number"
                      disabled={!canEdit}
                      min={0}
                      max={180}
                      value={shift.closingCutoffMinutes ?? 30}
                      onChange={(e) => updateShift(idx, "closingCutoffMinutes", Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[#2563EB]"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
};
