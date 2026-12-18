import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: {
    success: (msg: string) => void;
    error: (msg: string) => void;
    info: (msg: string) => void;
    warning: (msg: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_DURATION = 3400;

const TOAST_THEME: Record<
  ToastType,
  {
    icon: React.ReactNode;
    ring: string;
    dot: string;
    iconBg: string;
    bar: string;
    label: string;
  }
> = {
  success: {
    icon: <CheckCircle2 size={15} className="text-[#1D4ED8] dark:text-[#60A5FA]" />,
    ring: "border-[#2563EB]/30 dark:border-[#3B82F6]/35",
    dot: "bg-[#2563EB]",
    iconBg: "bg-[#EFF6FF] dark:bg-[#2563EB]/20",
    bar: "bg-[#2563EB]",
    label: "Success",
  },
  error: {
    icon: <AlertCircle size={15} className="text-rose-600 dark:text-rose-400" />,
    ring: "border-rose-500/35",
    dot: "bg-rose-500",
    iconBg: "bg-rose-500/12",
    bar: "bg-rose-500",
    label: "Error",
  },
  warning: {
    icon: <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400" />,
    ring: "border-amber-500/35",
    dot: "bg-amber-500",
    iconBg: "bg-amber-500/12",
    bar: "bg-amber-500",
    label: "Warning",
  },
  info: {
    icon: <Info size={15} className="text-[#1E3A8A] dark:text-[#93C5FD]" />,
    ring: "border-[var(--border-color)]",
    dot: "bg-[#64748B]",
    iconBg: "bg-[var(--bg-subtle)]",
    bar: "bg-[#2563EB]/75",
    label: "Notice",
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type: ToastType, message: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setItems((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => remove(id), TOAST_DURATION);
    },
    [remove]
  );

  const toast = {
    success: (m: string) => push("success", m),
    error: (m: string) => push("error", m),
    info: (m: string) => push("info", m),
    warning: (m: string) => push("warning", m),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Top-Right Solid Toast Stack (No Blur) */}
      <div className="fixed top-5 right-5 z-[120] flex flex-col items-end gap-2.5 w-[calc(100%-2.5rem)] max-w-[380px] pointer-events-none">
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const theme = TOAST_THEME[item.type];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: 28, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className={`pointer-events-auto relative w-full overflow-hidden rounded-2xl border ${theme.ring} bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[0_12px_28px_-6px_rgba(15,23,42,0.16)] dark:shadow-[0_14px_32px_-6px_rgba(0,0,0,0.65)]`}
              >
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-8 w-8 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0`}
                    >
                      {theme.icon}
                    </span>

                    <div className="min-w-0 flex flex-col">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[var(--text-muted)] leading-none mb-0.5">
                        <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                        {theme.label}
                      </span>
                      <span className="text-[12.5px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                        {item.message}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    title="Dismiss"
                    className="h-7 w-7 rounded-full border border-transparent hover:border-[var(--border-color)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer shrink-0"
                  >
                    <X size={13} />
                  </button>
                </div>

                {/* Auto-Dismiss Progress Bar */}
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: TOAST_DURATION / 1000, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className={`h-[2.5px] w-full ${theme.bar}`}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx.toast;
};