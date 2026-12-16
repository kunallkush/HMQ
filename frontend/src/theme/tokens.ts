export type ThemeMode = "light" | "dark";
export type NavLayout = "sidebar" | "topbar";

export const REFINED_PALETTE = {
  brand: {
    primary: "#2563EB",
    hover: "#1D4ED8",
    mint: "#3B82F6",
    softLight: "#EFF6FF",
    softDark: "rgba(37, 99, 235, 0.16)",
    forest: "#1E3A8A",
    ink: "#0F172A",
  },
  light: {
    canvas: "#F4F6FA",
    card: "#FFFFFF",
    subtle: "#EEF2F8",
    border: "#DCE3EE",
    borderStrong: "#CBD5E1",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    textMuted: "#64748B",
    gridHeader: "#EBF1FA",
    gridHover: "#F2F6FD",
  },
  dark: {
    canvas: "#0B0F19",
    card: "#111827",
    subtle: "#1E293B",
    border: "#263244",
    borderStrong: "#334155",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textMuted: "#94A3B8",
    gridHeader: "#162033",
    gridHover: "rgba(59, 130, 246, 0.1)",
  },
};

export const COMMON_UI = {
  bentoCard:
    "rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.5)] transition-all duration-200",
  pillBtnPrimary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-4 py-2.5 text-xs leading-none whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-[0_6px_16px_-3px_rgba(37,99,235,0.42)] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
  pillBtnInk:
    "inline-flex items-center justify-center gap-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#F8FAFC] dark:hover:bg-white text-white dark:text-[#0F172A] font-semibold px-4 py-2.5 text-xs leading-none whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-[0.97]",
  pillBtnGhost:
    "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold px-3.5 py-2 text-xs leading-none whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-[0.97]",
  inputBase:
    "w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/75 focus:bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 transition-all",
  sectionEyebrow:
    "text-[11px] font-bold uppercase tracking-[0.08em] text-[#2563EB] dark:text-[#60A5FA]",
};
