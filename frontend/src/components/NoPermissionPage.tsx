import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Compass,
  Copy,
  Crown,
  KeyRound,
  Lock,
  LogOut,
  Radar,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { COMMON_UI } from "@/theme/tokens";

interface NoPermissionPageProps {
  requiredPermission?: string;
  mode?: "forbidden" | "not-found" | "plan-locked";
  lockedModule?: string;
}

const ALLOWED_DESTINATIONS = [
  { label: "Dashboard", path: "/", perm: "dashboard.view" },
  { label: "Raw Materials", path: "/raw-materials", perm: "raw-materials.view" },
  { label: "Customer Orders", path: "/customer-orders", perm: "customer-orders.view" },
  { label: "Subscription & Plan", path: "/subscription", perm: "subscription.view" },
];

export const NoPermissionPage: React.FC<NoPermissionPageProps> = ({
  requiredPermission,
  mode = "forbidden",
  lockedModule,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, subscription, hasPermission, logout } = useAuth();
  const [copied, setCopied] = useState(false);

  const is404 = mode === "not-found";
  const isPlanLocked = mode === "plan-locked";
  const allowedPages = ALLOWED_DESTINATIONS.filter((item) => hasPermission(item.perm));

  const handleCopyRequest = () => {
    const text = isPlanLocked
      ? `Hi Owner/Admin, please upgrade our ${subscription?.planName || "current"} subscription plan to unlock the "${lockedModule || requiredPermission}" module (${location.pathname}).`
      : `Hi Admin, please grant "${requiredPermission || "module"}" permission to ${
          user?.fullName || "my account"
        } (${user?.email || ""}) for route ${location.pathname}.`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative flex items-center justify-center min-h-[78vh] px-4 py-10 overflow-hidden select-none">
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.6, 0.35] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className={`pointer-events-none absolute -top-16 h-80 w-80 rounded-full blur-3xl ${
          is404 ? "bg-[#2563EB]/15" : isPlanLocked ? "bg-amber-500/18" : "bg-rose-500/15"
        }`}
      />

      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="relative w-full max-w-xl rounded-[30px] border border-[var(--border-color)] bg-[var(--bg-card)]/95 backdrop-blur-xl shadow-[0_28px_70px_-15px_rgba(17,24,39,0.18)] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-subtle)]/60 px-6 py-3">
          <div
            className={`inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest ${
              is404
                ? "text-[#1D4ED8] dark:text-[#60A5FA]"
                : isPlanLocked
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-rose-500"
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  is404 ? "bg-[#2563EB]" : isPlanLocked ? "bg-amber-500" : "bg-rose-500"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  is404 ? "bg-[#2563EB]" : isPlanLocked ? "bg-amber-500" : "bg-rose-500"
                }`}
              />
            </span>
            <span>
              {is404
                ? "404 • Route Lost"
                : isPlanLocked
                  ? `Plan Gate • ${subscription?.planName || "Tier Restricted"}`
                  : "403 • Security Lock"}
            </span>
          </div>

          <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)] truncate max-w-[200px]">
            {location.pathname}
          </span>
        </div>

        <div className="px-7 pt-8 pb-7 sm:px-9 text-center">
          <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
              className={`absolute inset-0 rounded-full border border-dashed ${
                is404
                  ? "border-[#2563EB]/40"
                  : isPlanLocked
                    ? "border-amber-500/45"
                    : "border-rose-500/35"
              }`}
            />
            <motion.div
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border shadow-lg ${
                is404
                  ? "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]"
                  : isPlanLocked
                    ? "border-amber-500/30 bg-amber-500/12 text-amber-500"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-500"
              }`}
            >
              {is404 ? <Compass size={30} /> : isPlanLocked ? <Crown size={30} /> : <ShieldAlert size={30} />}
              <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--bg-card)] bg-[#111827] text-white shadow-sm">
                {is404 ? <Radar size={11} /> : <Lock size={11} />}
              </span>
            </motion.div>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)] m-0">
            {is404
              ? "Looks Like You’re Lost"
              : isPlanLocked
                ? "Module Locked on Current Plan"
                : "Permission Not Allowed"}
          </h1>
          <p className="mt-2 mx-auto max-w-md text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {is404 ? (
              <>The page you’re trying to reach doesn’t exist in HMQ ERP.</>
            ) : isPlanLocked ? (
              <>
                Your organization is currently on the{" "}
                <strong className="text-[var(--text-primary)]">{subscription?.planName || "Starter"}</strong> plan,
                which does not include the <strong className="font-mono text-amber-600 dark:text-amber-400">{lockedModule}</strong> module.
              </>
            ) : (
              <>
                Your role doesn’t have security clearance for this workspace. Ask your{" "}
                <strong className="text-[var(--text-primary)]">Admin/Owner</strong> to unlock it.
              </>
            )}
          </p>

          {!is404 && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA]">
                  {isPlanLocked ? <Crown size={16} /> : <UserCheck size={16} />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {isPlanLocked ? "Active Subscription" : "Current Role"}
                  </div>
                  <div className="truncate text-xs font-extrabold text-[var(--text-primary)]">
                    {isPlanLocked ? subscription?.planName || "Starter" : user?.role?.name || "Unassigned"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
                  <KeyRound size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {isPlanLocked ? "Locked Module" : "Required Permission"}
                  </div>
                  <div className="truncate font-mono text-xs font-bold text-rose-500">
                    {lockedModule || requiredPermission || "restricted-access"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {allowedPages.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]/35 p-4">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                <Sparkles size={12} className="text-[#2563EB]" />
                <span>Jump to Your Available Modules</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {allowedPages.slice(0, 4).map((dest) => (
                  <button
                    key={dest.path}
                    type="button"
                    onClick={() => navigate(dest.path, { replace: true })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#2563EB]/30 bg-[#2563EB]/10 hover:bg-[#2563EB] text-[#1D4ED8] dark:text-[#60A5FA] hover:text-white px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>{dest.label}</span>
                    <ArrowRight size={12} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 pt-5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-center sm:justify-between gap-2.5">
            {!is404 ? (
              <button
                type="button"
                onClick={handleCopyRequest}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/80 hover:bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-all cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-[#2563EB]" />
                    <span className="text-[#1D4ED8] dark:text-[#60A5FA]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} className="text-[var(--text-muted)]" />
                    <span>{isPlanLocked ? "Copy Upgrade Request" : "Copy Access Request"}</span>
                  </>
                )}
              </button>
            ) : (
              <button type="button" onClick={() => navigate(-1)} className={COMMON_UI.pillBtnGhost}>
                Go Back
              </button>
            )}

            {isPlanLocked && hasPermission("subscription.view") ? (
              <button
                type="button"
                onClick={() => navigate("/subscription", { replace: true })}
                className={COMMON_UI.pillBtnPrimary}
              >
                <Crown size={14} />
                <span>Upgrade Subscription Plan</span>
              </button>
            ) : allowedPages.length > 0 ? (
              <button
                type="button"
                onClick={() => navigate(allowedPages[0].path, { replace: true })}
                className={COMMON_UI.pillBtnPrimary}
              >
                <span>Open {allowedPages[0].label}</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate("/login", { replace: true });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 hover:bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition-all cursor-pointer"
              >
                <LogOut size={13} />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
