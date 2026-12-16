import React, { useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle } from "lucide-react";

export interface RadioOption {
  label: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

export interface CommonRadioGroupProps {
  label?: string;
  required?: boolean;
  options: RadioOption[];
  value: string | number;
  onChange: (val: any) => void;
  error?: string;
  helperText?: string;
  layout?: "horizontal" | "vertical" | "cards";
  disabled?: boolean;
  className?: string;
}

export const CommonRadioGroup: React.FC<CommonRadioGroupProps> = ({
  label,
  required,
  options,
  value,
  onChange,
  error,
  helperText,
  layout = "horizontal",
  disabled = false,
  className = "",
}) => {
  const groupId = useId();

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-[var(--text-primary)] mb-2">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <div
        role="radiogroup"
        className={
          layout === "cards"
            ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            : layout === "vertical"
              ? "flex flex-col gap-2"
              : "flex flex-wrap items-center gap-2.5"
        }
      >
        {options.map((opt) => {
          const checked = String(opt.value) === String(value);
          const isDisabled = disabled || opt.disabled;

          return (
            <motion.button
              key={`${groupId}-${opt.value}`}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={isDisabled}
              whileTap={isDisabled ? undefined : { scale: 0.985 }}
              onClick={() => !isDisabled && onChange(opt.value)}
              className={`relative flex items-start gap-3 text-left transition-all border ${
                layout === "cards" ? "p-3.5 rounded-2xl" : "px-3.5 py-2.5 rounded-xl"
              } ${
                isDisabled
                  ? "opacity-50 cursor-not-allowed border-[var(--border-color)] bg-[var(--bg-subtle)]/40"
                  : checked
                    ? "cursor-pointer border-[#2563EB] bg-[#2563EB]/10 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.28)]"
                    : error
                      ? "cursor-pointer border-rose-500/60 bg-rose-500/[0.03]"
                      : "cursor-pointer border-[var(--border-color)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-card)] hover:border-[#2563EB]/50"
              }`}
            >
              <span
                className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                  checked ? "border-[#2563EB] bg-[#2563EB]/15" : "border-[var(--border-color)] bg-[var(--bg-card)]"
                }`}
              >
                <AnimatePresence>
                  {checked && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: "spring", stiffness: 520, damping: 28 }}
                      className="h-2.5 w-2.5 rounded-full bg-[#2563EB]"
                    />
                  )}
                </AnimatePresence>
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {opt.icon && <span className="text-[#2563EB] shrink-0">{opt.icon}</span>}
                  <span className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</span>
                  {opt.badge && (
                    <span className="rounded-full bg-[#2563EB]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#1D4ED8] dark:text-[#60A5FA]">
                      {opt.badge}
                    </span>
                  )}
                </div>
                {opt.description && (
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug m-0">
                    {opt.description}
                  </p>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-500 m-0"
          >
            <AlertCircle size={12} className="shrink-0" />
            <span>{error}</span>
          </motion.p>
        ) : helperText ? (
          <p className="mt-1 text-[11px] text-[var(--text-muted)] m-0">{helperText}</p>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
