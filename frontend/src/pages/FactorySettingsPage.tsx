import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { CommonRadioGroup, CommonSwitch, PageHeader } from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const FactorySettingsPage: React.FC = () => {
  const toast = useToast();
  const [rules, setRules] = useState<any>({
    allowGrnWithoutPo: true,
    valuationMethod: "WEIGHTED_AVG",
    reserveStockOnOrderApproval: false,
    trackDieAsStockItem: false,
    requireDispatchApproval: false,
    requireAdjustmentApproval: true,
  });

  useEffect(() => {
    api.get("/erp/settings").then((res) => {
      if (res.data?.data) setRules(res.data.data);
    });
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put("/erp/settings", rules);
    toast.success("HMQ Factory policy rules updated");
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="OWNER GOVERNANCE"
        title="Factory Policy & Owner Confirmation Rules"
        description="Configure PO requirements, stock valuation method, order material reservation, and approval gates."
      />
      <form onSubmit={saveSettings} className={`${COMMON_UI.bentoCard} p-6 max-w-3xl flex flex-col gap-4`}>
        <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
          <CommonSwitch
            checked={Boolean(rules.allowGrnWithoutPo)}
            onChange={(val) => setRules({ ...rules, allowGrnWithoutPo: val })}
            label="Allow Stock In (GRN) receiving without a Purchase Order"
            description="Permits direct inward receiving entries when no PO is linked"
          />
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
          <CommonSwitch
            checked={Boolean(rules.reserveStockOnOrderApproval)}
            onChange={(val) => setRules({ ...rules, reserveStockOnOrderApproval: val })}
            label="Reserve Raw Material Stock automatically upon GM Order Approval"
            description="Allocates BOM raw material quantities immediately upon GM sign-off"
          />
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-color)]">
          <CommonSwitch
            checked={Boolean(rules.trackDieAsStockItem)}
            onChange={(val) => setRules({ ...rules, trackDieAsStockItem: val })}
            label="Track Die/Moulds as Inventory Stock Items"
            description="Maintain stock quantities alongside master catalog compatibility"
          />
        </div>
        <CommonRadioGroup
          label="Inventory Valuation Method"
          layout="cards"
          value={rules.valuationMethod}
          onChange={(val) => setRules({ ...rules, valuationMethod: val })}
          options={[
            { label: "Weighted Average Rate", value: "WEIGHTED_AVG", description: "Recalculates moving average cost on every GRN post" },
            { label: "First-In First-Out (FIFO)", value: "FIFO", description: "Values stock consumption using oldest batch rates first" },
          ]}
        />
        <div className="pt-2">
          <button type="submit" className={COMMON_UI.pillBtnPrimary}>
            <Save size={14} /> Save Factory Rules
          </button>
        </div>
      </form>
    </div>
  );
};
