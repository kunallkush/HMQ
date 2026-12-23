import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const SlideOverDrawer: React.FC<SlideOverDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  footer,
  children,
  maxWidthClass = "max-w-lg",
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end p-0 sm:p-2.5">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0F19]/45 backdrop-blur-[2px]"
          />

          {/* Floating Royal Sapphire Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 34, stiffness: 380 }}
            className={`relative z-10 flex flex-col w-full ${maxWidthClass} h-full sm:rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.3)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] overflow-hidden`}
          >
            {/* Top accent hairline */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-color)] bg-[var(--bg-card)] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {icon && (
                  <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/18 border border-[#2563EB]/20 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-heading text-sm sm:text-[15px] font-extrabold text-[var(--text-primary)] m-0 leading-tight truncate">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0 truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                title="Close (Esc)"
                className="w-7 h-7 rounded-full border border-transparent hover:border-[var(--border-color)] bg-[var(--bg-subtle)]/70 hover:bg-rose-500/12 flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 cursor-pointer transition-all shrink-0 active:scale-90"
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 bg-[var(--bg-canvas)]/45">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="px-5 py-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-end gap-2 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
