import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Maximize2, Minimize2, Sparkles, X } from "lucide-react";

interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
  autoFocusFirst?: boolean;
}

export const SlideOverDrawer: React.FC<SlideOverDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  badge,
  icon,
  footer,
  children,
  maxWidthClass = "max-w-xl",
  autoFocusFirst = true,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setExpanded(false);
      setScrollPct(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        setExpanded((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);

    let timer: number | undefined;
    if (autoFocusFirst) {
      timer = window.setTimeout(() => {
        const firstField = bodyRef.current?.querySelector<HTMLElement>(
          'input:not([disabled]):not([type="hidden"]), textarea:not([disabled])'
        );
        firstField?.focus();
      }, 220);
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      if (timer) window.clearTimeout(timer);
    };
  }, [open, onClose, autoFocusFirst]);

  const handleScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    setScrollPct(maxScroll > 0 ? Math.min(100, (el.scrollTop / maxScroll) * 100) : 0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end p-0 sm:p-3.5"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Soft Dimmed Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[3px]"
          />

          {/* Single Clean Floating Card */}
          <motion.div
            initial={{ x: "105%", scale: 0.98 }}
            animate={{ x: 0, scale: 1 }}
            exit={{ x: "105%", scale: 0.98 }}
            transition={{ type: "spring", damping: 32, stiffness: 350 }}
            className={`relative z-10 flex flex-col w-full ${
              expanded ? "max-w-6xl" : maxWidthClass
            } h-full sm:rounded-[26px] bg-[var(--bg-card)] border border-[var(--border-color)] shadow-[0_24px_70px_-14px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_80px_-12px_rgba(0,0,0,0.75)] overflow-hidden transition-[max-width] duration-250 ease-out`}
          >
            {/* Softer Royal Sapphire Header */}
            <div className="relative shrink-0 bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] px-6 py-4 text-white overflow-hidden">
              <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/15 blur-2xl" />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-white/18 border border-white/25 text-white flex items-center justify-center shrink-0">
                    {icon || <Sparkles size={18} />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-[15.5px] font-extrabold tracking-tight text-white m-0 leading-tight truncate">
                        {title}
                      </h3>
                      {badge && (
                        <span className="inline-flex items-center rounded-full bg-white/20 border border-white/30 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-widest text-white shrink-0">
                          {badge}
                        </span>
                      )}
                    </div>
                    {subtitle && (
                      <p className="text-[11.5px] text-blue-50/90 mt-0.5 m-0 truncate">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>

                {/* Control Cluster */}
                <div className="flex items-center gap-1 rounded-2xl bg-white/15 border border-white/20 p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    title={expanded ? "Restore width (Ctrl+Shift+E)" : "Expand drawer (Ctrl+Shift+E)"}
                    className="hidden sm:inline-flex w-8 h-8 rounded-xl hover:bg-white/25 text-white items-center justify-center cursor-pointer transition-all active:scale-90"
                  >
                    {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    title="Close (Esc)"
                    className="w-8 h-8 rounded-xl hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer transition-all active:scale-90"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Scroll Progress Line */}
              <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white/15">
                <div
                  className="h-full bg-white/90 transition-[width] duration-150"
                  style={{ width: `${scrollPct}%` }}
                />
              </div>
            </div>

            {/* Single Card Body (No Extra Nested Card) */}
            <div
              ref={bodyRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto px-6 py-5 bg-[var(--bg-card)]"
            >
              {children}
            </div>

            {/* Docked Footer */}
            {footer && (
              <div className="px-6 py-3.5 border-t border-[var(--border-color)] bg-[var(--bg-subtle)]/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--text-muted)]">
                  Press
                  <kbd className="rounded border border-[var(--border-color)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold">
                    ESC
                  </kbd>
                  to close
                </span>
                <div className="flex items-center gap-2 ml-auto">{footer}</div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/** Optional section wrapper for grouping fields inside drawers */
export const DrawerSection: React.FC<{
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ title, description, children, className = "" }) => (
  <div
    className={`rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/35 p-4 ${className}`}
  >
    {(title || description) && (
      <div className="mb-3 pb-2 border-b border-[var(--border-color)]/70">
        {title && (
          <div className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-[#2563EB] dark:text-[#60A5FA]">
            {title}
          </div>
        )}
        {description && (
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
            {description}
          </p>
        )}
      </div>
    )}
    {children}
  </div>
);

/** Reusable footer action bar for Save / Cancel inside SlideOverDrawer */
export const DrawerFooterActions: React.FC<{
  onCancel: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  formId?: string;
  onSubmit?: () => void;
}> = ({
  onCancel,
  submitLabel = "Save Changes",
  cancelLabel = "Cancel",
  loading = false,
  disabled = false,
  formId,
  onSubmit,
}) => (
  <>
    <button
      type="button"
      onClick={onCancel}
      disabled={loading}
      className="inline-flex items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
    >
      {cancelLabel}
    </button>
    <button
      type={formId ? "submit" : "button"}
      form={formId}
      onClick={onSubmit}
      disabled={loading || disabled}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-3px_rgba(37,99,235,0.4)] transition-all cursor-pointer active:scale-[0.97] disabled:opacity-50"
    >
      {loading && <Loader2 size={13} className="animate-spin" />}
      <span>{loading ? "Saving..." : submitLabel}</span>
    </button>
  </>
);