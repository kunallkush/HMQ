import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check } from "lucide-react";

/* 1. SPRING SWITCH TOGGLE (Fixed visible thumb slide + flex justification) */
interface CommonSwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    error?: string;
    disabled?: boolean;
}

export const CommonSwitch: React.FC<CommonSwitchProps> = ({
    checked,
    onChange,
    label,
    description,
    error,
    disabled = false,
}) => (
    <div className="w-full">
        <div
            onClick={() => !disabled && onChange(!checked)}
            className={`flex items-center justify-between gap-3.5 select-none ${
                disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
            }`}
        >
            {(label || description) && (
                <div className="min-w-0 flex-1">
                    {label && (
                        <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                            {label}
                        </div>
                    )}
                    {description && (
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                            {description}
                        </div>
                    )}
                </div>
            )}

            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-invalid={Boolean(error)}
                disabled={disabled}
                onClick={(e) => {
                    e.stopPropagation();
                    if (!disabled) onChange(!checked);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                    checked
                        ? "justify-end bg-[#2563EB] shadow-[0_2px_10px_rgba(37,99,235,0.45)]"
                        : error
                            ? "justify-start bg-rose-500/10 border border-rose-500"
                            : "justify-start bg-slate-300/80 dark:bg-slate-700 border border-[var(--border-color)]"
                }`}
            >
                <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 540, damping: 32 }}
                    className="block h-5 w-5 rounded-full bg-white shadow-md"
                />
            </button>
        </div>

        <AnimatePresence>
            {error && (
                <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-500 m-0"
                >
                    <AlertCircle size={12} className="shrink-0" />
                    <span>{error}</span>
                </motion.p>
            )}
        </AnimatePresence>
    </div>
);

/* 2. CUSTOM SAPPHIRE CHECKBOX */
interface CommonCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    error?: string;
    disabled?: boolean;
}

export const CommonCheckbox: React.FC<CommonCheckboxProps> = ({
    checked,
    onChange,
    label,
    description,
    error,
    disabled = false,
}) => (
    <div>
        <label
            className={`inline-flex items-start gap-2.5 select-none ${
                disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
            }`}
        >
            <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-invalid={Boolean(error)}
                disabled={disabled}
                onClick={() => !disabled && onChange(!checked)}
                className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer ${
                    checked
                        ? "border-[#2563EB] bg-[#2563EB] text-white shadow-2xs"
                        : error
                            ? "border-rose-500 bg-rose-500/5 ring-2 ring-rose-500/15"
                            : "border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[#2563EB]"
                }`}
            >
                {checked && <Check size={12} strokeWidth={3} />}
            </button>

            {(label || description) && (
                <div className="leading-tight">
                    {label && (
                        <span className="block text-xs font-semibold text-[var(--text-primary)]">
                            {label}
                        </span>
                    )}
                    {description && (
                        <span className="block text-[11px] text-[var(--text-muted)] mt-0.5">
                            {description}
                        </span>
                    )}
                </div>
            )}
        </label>

        <AnimatePresence>
            {error && (
                <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-500 m-0"
                >
                    <AlertCircle size={12} className="shrink-0" />
                    <span>{error}</span>
                </motion.p>
            )}
        </AnimatePresence>
    </div>
);

/* 3. LIQUID SEGMENTED TABS */
interface SegmentedOption {
    label: string;
    value: string;
    icon?: React.ReactNode;
    count?: number;
}

interface CommonSegmentedTabsProps {
    id: string;
    options: SegmentedOption[];
    value: string;
    onChange: (val: string) => void;
}

export const CommonSegmentedTabs: React.FC<CommonSegmentedTabsProps> = ({
    id,
    options,
    value,
    onChange,
}) => (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/85 p-1">
        {options.map((opt) => {
            const active = opt.value === value;
            return (
                <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange(opt.value)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold leading-none transition-colors cursor-pointer ${
                        active
                            ? "text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                >
                    {active && (
                        <motion.span
                            layoutId={`jsa_seg_${id}`}
                            transition={{ type: "spring", stiffness: 420, damping: 28 }}
                            className="absolute inset-0 rounded-full bg-[#2563EB] shadow-[0_2px_8px_rgba(37,99,235,0.38)]"
                        />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                        {opt.icon}
                        <span>{opt.label}</span>
                        {opt.count !== undefined && (
                            <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                    active
                                        ? "bg-white/20 text-white"
                                        : "bg-[var(--bg-card)] text-[var(--text-muted)]"
                                }`}
                            >
                                {opt.count}
                            </span>
                        )}
                    </span>
                </button>
            );
        })}
    </div>
);

/* 4. STATUS PILL BADGE */
export type BadgeTone = "emerald" | "amber" | "rose" | "sky" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
    emerald:
        "bg-blue-500/12 text-[#1D4ED8] dark:text-[#60A5FA] border-blue-500/25",
    amber: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
    sky: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border-indigo-500/25",
    neutral:
        "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-color)]",
};

export const StatusBadge: React.FC<{
    label: string;
    tone?: BadgeTone;
    dot?: boolean;
}> = ({ label, tone = "neutral", dot = true }) => (
    <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        <span>{label}</span>
    </span>
);
