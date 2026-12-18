import React from "react";
import { motion } from "framer-motion";

interface PageHeaderProps {
  eyebrow?: string;
  badge?: string;
  title: string;
  description?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  badge,
  title,
  description,
  subtitle,
  actions,
}) => {
  const pillText = eyebrow || badge;
  const subText = description || subtitle;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 mb-2 border-b border-[var(--border-color)]"
    >
      <div className="min-w-0">
        {pillText && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/10 border border-[#2563EB]/20 text-[#1D4ED8] dark:text-[#60A5FA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1.5 leading-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
            {pillText}
          </div>
        )}
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)] m-0 leading-tight truncate">
          {title}
        </h1>
        {subText && (
          <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-1 m-0">
            {subText}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </motion.div>
  );
};
