import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, BarChart3, Bell, Boxes, CheckCheck, ChevronDown, ChevronLeft, ChevronRight,
  ClipboardCheck, Clock, Cog, Cpu, Crown, Factory, FileCheck2, LayoutDashboard, Layers,
  LogOut, Menu, Moon, PackageCheck, PanelLeft, PanelTop, Scale, Settings, ShieldCheck,
  ShoppingCart, Sun, Truck, Users, X,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { useAlerts } from "@/context/AlertContext";
import { formatDateTimeDDMMMYYYY } from "@/utils/dateFormat";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  group: string;
  moduleKey: string;
  permission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", path: "/", icon: <LayoutDashboard size={16} />, group: "Command", moduleKey: "dashboard", permission: "dashboard.view" },

  { label: "Raw Materials", path: "/raw-materials", icon: <Layers size={16} />, group: "Inventory", moduleKey: "raw-materials", permission: "raw-materials.view" },
  { label: "Suppliers", path: "/suppliers", icon: <Users size={16} />, group: "Inventory", moduleKey: "suppliers", permission: "suppliers.view" },
  { label: "Purchase Orders", path: "/purchase-orders", icon: <ShoppingCart size={16} />, group: "Inventory", moduleKey: "purchase-orders", permission: "purchase-orders.view" },
  { label: "Stock In (GRN)", path: "/stock-in", icon: <Boxes size={16} />, group: "Inventory", moduleKey: "stock-in", permission: "stock-in.view" },
  { label: "Stock Out (Issue)", path: "/stock-out", icon: <FileCheck2 size={16} />, group: "Inventory", moduleKey: "stock-out", permission: "stock-out.view" },
  { label: "Stock Ledger", path: "/stock-ledger", icon: <Scale size={16} />, group: "Inventory", moduleKey: "stock-ledger", permission: "stock-ledger.view" },

  { label: "Customer Orders", path: "/customer-orders", icon: <ClipboardCheck size={16} />, group: "Production", moduleKey: "customer-orders", permission: "customer-orders.view" },
  { label: "Machine Planning", path: "/production-plans", icon: <Cpu size={16} />, group: "Production", moduleKey: "production-plans", permission: "production-plans.view" },
  { label: "Floor Job Cards", path: "/job-cards", icon: <Factory size={16} />, group: "Production", moduleKey: "job-cards", permission: "job-cards.view" },
  { label: "Shift Closing", path: "/shift-closings", icon: <Clock size={16} />, group: "Production", moduleKey: "shift-closings", permission: "shift-closings.view" },

  { label: "Packing & FG", path: "/packing", icon: <PackageCheck size={16} />, group: "Fulfillment", moduleKey: "packing", permission: "packing.view" },
  { label: "Dispatch", path: "/dispatch", icon: <Truck size={16} />, group: "Fulfillment", moduleKey: "dispatch", permission: "dispatch.view" },

  { label: "MIS Reports", path: "/reports", icon: <BarChart3 size={16} />, group: "Governance", moduleKey: "reports", permission: "reports.view" },
  { label: "Plant Masters", path: "/masters", icon: <Cog size={16} />, group: "Governance", moduleKey: "masters", permission: "masters.view" },
  { label: "Employees & Access", path: "/users", icon: <Users size={16} />, group: "Governance", moduleKey: "users", permission: "users.view" },
  { label: "Roles & Matrix", path: "/roles", icon: <ShieldCheck size={16} />, group: "Governance", moduleKey: "roles", permission: "roles.view" },
  { label: "Factory Rules", path: "/settings", icon: <Settings size={16} />, group: "Governance", moduleKey: "settings", permission: "settings.view" },
  { label: "Audit Trail", path: "/audit-logs", icon: <Activity size={16} />, group: "Governance", moduleKey: "audit-logs", permission: "audit-logs.view" },
  { label: "Subscription & Plan", path: "/subscription", icon: <Crown size={16} />, group: "Governance", moduleKey: "subscription", permission: "subscription.view" },
  { label: "Provider Console", path: "/provider-console", icon: <ShieldCheck size={16} />, group: "SaaS Provider", moduleKey: "saas-provider", permission: "saas-provider.view" },
];

export const MainShell: React.FC = () => {
  const { isDark, toggleTheme, navLayout, toggleNavLayout } = useTheme();
  const { user, subscription, logout, hasPermission, hasModuleAccess, isProviderSuperAdmin } = useAuth();
  const { alerts, unreadCount, markAsRead } = useAlerts();
  const navigate = useNavigate();
  const location = useLocation();

  const [openTopGroup, setOpenTopGroup] = useState<string | null>(null);
  const [alertDrawerOpen, setAlertDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const topNavRef = useRef<HTMLDivElement>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("hmq_sidebar_collapsed") === "true";
  });

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem("hmq_nav_collapsed_groups");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem("hmq_sidebar_collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem("hmq_nav_collapsed_groups", JSON.stringify(collapsedGroups));
  }, [collapsedGroups]);

  // Close topbar dropdown on outside click or route change
  useEffect(() => {
    setOpenTopGroup(null);
  }, [location.pathname, navLayout]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (topNavRef.current && !topNavRef.current.contains(e.target as Node)) {
        setOpenTopGroup(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) =>
          hasModuleAccess(item.moduleKey) &&
          (!item.permission || hasPermission(item.permission))
      ),
    [user, subscription, hasPermission, hasModuleAccess]
  );

  const isRouteActive = (targetPath: string) => {
    const current = location.pathname.replace(/\/+$/, "") || "/";
    const target = targetPath.replace(/\/+$/, "") || "/";
    return current === target;
  };

  useEffect(() => {
    const activeItem = visibleNavItems.find((item) => isRouteActive(item.path));
    if (activeItem && collapsedGroups[activeItem.group]) {
      setCollapsedGroups((prev) => ({ ...prev, [activeItem.group]: false }));
    }
  }, [location.pathname, visibleNavItems]);

  const groupedNav = useMemo(() => {
    return visibleNavItems.reduce<Record<string, NavItem[]>>((acc, item) => {
      acc[item.group] = acc[item.group] || [];
      acc[item.group].push(item);
      return acc;
    }, {});
  }, [visibleNavItems]);

  const PlanBadgePill = () => {
    if (!subscription) return null;
    const isEnterprise = subscription.planCode === "ENTERPRISE";
    return (
      <button
        type="button"
        onClick={() => navigate(isProviderSuperAdmin ? "/provider-console" : "/subscription")}
        title={isProviderSuperAdmin ? "Open Provider Master Console" : "Manage Subscription Plan"}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold tracking-wide transition-all cursor-pointer ${
          subscription.isExpired && !isProviderSuperAdmin
            ? "border-rose-500/40 bg-rose-500/12 text-rose-500"
            : isEnterprise
              ? "border-[#2563EB]/35 bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA]"
              : "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300"
        }`}
      >
        <Crown size={12} />
        <span>{isProviderSuperAdmin ? "PROVIDER" : subscription.planCode}</span>
      </button>
    );
  };

  const BrandBadge = ({ compact = false }: { compact?: boolean }) => (
    <div onClick={() => navigate("/")} className="flex items-center gap-2.5 cursor-pointer select-none min-w-0">
      <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] flex items-center justify-center text-white shadow-[0_6px_16px_-3px_rgba(37,99,235,0.45)] font-heading font-extrabold text-xs">
        {subscription?.organizationName?.slice(0, 3).toUpperCase() || "ERP"}
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="font-heading font-extrabold text-[14.5px] tracking-tight text-[var(--text-primary)] leading-none truncate">
            {subscription?.organizationName || "HMQ Shoes Venture"}
          </div>
          <div className="text-[10px] font-bold text-[#2563EB] dark:text-[#60A5FA] tracking-[0.08em] uppercase mt-1 truncate">
            Sole Manufacturing ERP
          </div>
        </div>
      )}
    </div>
  );

  const AlertBellButton = () => (
    <button
      type="button"
      onClick={() => setAlertDrawerOpen(true)}
      title="Live Manufacturing & Stock Alerts"
      className="relative h-9 w-9 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer transition-colors"
    >
      <Bell size={15} className={unreadCount > 0 ? "text-amber-500 animate-pulse" : ""} />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );

  const ControlCluster = () => (
    <div className="flex items-center gap-2 shrink-0">
      <PlanBadgePill />
      <AlertBellButton />
      <button
        type="button"
        onClick={toggleNavLayout}
        title={navLayout === "sidebar" ? "Switch to Top Bar Layout" : "Switch to Sidebar Layout"}
        className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] px-3.5 h-9 text-xs font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer"
      >
        {navLayout === "sidebar" ? <PanelTop size={14} className="text-[#2563EB]" /> : <PanelLeft size={14} className="text-[#2563EB]" />}
        <span className="hidden xl:inline">{navLayout === "sidebar" ? "Top Bar" : "Sidebar"}</span>
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        className="h-9 w-9 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer transition-colors"
      >
        {isDark ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
      </button>
      <button
        type="button"
        onClick={async () => { await logout(); navigate("/login"); }}
        title="Sign out"
        className="h-9 w-9 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-rose-500/10 hover:border-rose-500/30 flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer transition-colors"
      >
        <LogOut size={15} />
      </button>
    </div>
  );

  const renderNavGroups = (compact = false, onNavigate?: () => void) => (
    <div className="flex-1 overflow-y-auto px-3 py-3.5 flex flex-col gap-2.5">
      {Object.entries(groupedNav).map(([group, items]) => {
        const isGroupCollapsed = Boolean(collapsedGroups[group]) && !compact;
        const hasActiveChild = items.some((it) => isRouteActive(it.path));

        return (
          <div key={group}>
            {!compact ? (
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/70 transition-colors cursor-pointer"
              >
                <span className={hasActiveChild ? "text-[#2563EB] dark:text-[#60A5FA]" : ""}>
                  {group}
                </span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${isGroupCollapsed ? "-rotate-90" : "rotate-0"}`}
                />
              </button>
            ) : (
              <div className="h-px bg-[var(--border-color)] my-1.5 mx-2" />
            )}

            <AnimatePresence initial={false}>
              {!isGroupCollapsed && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeInOut" }}
                  className="overflow-hidden flex flex-col gap-0.5 mt-1"
                >
                  {items.map((item) => {
                    const active = isRouteActive(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={onNavigate}
                        title={compact ? item.label : undefined}
                        className={`group relative flex items-center ${compact ? "justify-center px-2 py-2.5" : "gap-2.5 px-3.5 py-2"} rounded-xl text-xs font-semibold transition-colors ${
                          active
                            ? "text-white font-bold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="hmq_sidebar_pill"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] shadow-[0_4px_14px_-3px_rgba(37,99,235,0.45)]"
                          />
                        )}
                        <span className={`relative z-10 shrink-0 ${active ? "text-white" : "text-[var(--text-muted)] group-hover:text-[#2563EB]"}`}>
                          {item.icon}
                        </span>
                        {!compact && <span className="relative z-10 truncate">{item.label}</span>}
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );

  const renderLiveAlertDrawer = () => (
    <AnimatePresence>
      {alertDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAlertDrawerOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="relative z-10 w-full max-w-md bg-[var(--bg-card)] border-l border-[var(--border-color)] h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 h-16 border-b border-[var(--border-color)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB] animate-ping" />
                <div>
                  <h3 className="font-heading font-extrabold text-sm text-[var(--text-primary)] leading-none">
                    Live Factory & Stock Alerts
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Real-time feed for {user?.role?.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button type="button" onClick={() => markAsRead()} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer">
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
                <button type="button" onClick={() => setAlertDrawerOpen(false)} className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer">
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
              {alerts.length === 0 ? (
                <div className="py-16 text-center text-xs text-[var(--text-muted)]">
                  No active plant or inventory alerts right now.
                </div>
              ) : (
                alerts.map((al) => {
                  const badgeStyle =
                    al.severity === "critical"
                      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
                      : al.severity === "warning"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                        : "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30";
                  return (
                    <div
                      key={al._id}
                      onClick={() => {
                        markAsRead(al._id);
                        setAlertDrawerOpen(false);
                        if (al.route) navigate(al.route);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        al.isRead ? "border-[var(--border-color)] bg-[var(--bg-subtle)]/40 opacity-75" : "border-[#2563EB]/35 bg-[var(--bg-subtle)]/90 shadow-xs"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${badgeStyle}`}>
                          {al.type.replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {formatDateTimeDDMMMYYYY(al.createdAt)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{al.title}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">{al.message}</div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // ================= TOP BAR LAYOUT (Clean h-16 Header + Grouped Dropdown Menus) =================
  if (navLayout === "topbar") {
    return (
      <div className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-color)] bg-[var(--bg-card)]/95 backdrop-blur-md">
          <div className="w-full h-full px-5 flex items-center justify-between gap-4">
            {/* Left: Brand */}
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden h-9 w-9 rounded-xl border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Menu size={16} />
              </button>
              <BrandBadge />
            </div>

            {/* Center: Clean Grouped Mega-Dropdowns (Zero Clutter!) */}
            <nav ref={topNavRef} className="hidden lg:flex items-center gap-1">
              {Object.entries(groupedNav).map(([group, items]) => {
                const isSingle = items.length === 1;
                const hasActive = items.some((it) => isRouteActive(it.path));
                const isOpen = openTopGroup === group;

                if (isSingle) {
                  const singleItem = items[0];
                  return (
                    <Link
                      key={group}
                      to={singleItem.path}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 h-9 text-xs font-semibold transition-all whitespace-nowrap ${
                        hasActive
                          ? "bg-[#2563EB] text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.45)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {singleItem.icon}
                      <span>{singleItem.label}</span>
                    </Link>
                  );
                }

                return (
                  <div key={group} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenTopGroup(isOpen ? null : group)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 h-9 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        hasActive
                          ? "bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA] font-bold"
                          : isOpen
                            ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span>{group}</span>
                      <ChevronDown
                        size={13}
                        className={`transition-transform duration-150 ${isOpen ? "rotate-180 text-[#2563EB]" : "opacity-70"}`}
                      />
                    </button>

                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          className="absolute left-0 top-full mt-2 w-60 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.2)] dark:shadow-[0_20px_50px_-10px_rgba(0,0,0,0.7)] z-50"
                        >
                          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.09em] text-[var(--text-muted)]">
                            {group}
                          </div>
                          <div className="flex flex-col gap-0.5 mt-0.5">
                            {items.map((item) => {
                              const active = isRouteActive(item.path);
                              return (
                                <Link
                                  key={item.path}
                                  to={item.path}
                                  onClick={() => setOpenTopGroup(null)}
                                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                    active
                                      ? "bg-[#2563EB] text-white font-bold shadow-xs"
                                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                                  }`}
                                >
                                  <span className={active ? "text-white" : "text-[#2563EB]"}>{item.icon}</span>
                                  <span>{item.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            {/* Right: Controls */}
            <ControlCluster />
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 bg-black/45 backdrop-blur-xs" />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                className="relative z-10 w-64 bg-[var(--bg-card)] border-r border-[var(--border-color)] h-full flex flex-col"
              >
                <div className="h-16 px-4 border-b border-[var(--border-color)] flex items-center justify-between">
                  <BrandBadge />
                  <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg text-[var(--text-muted)]">
                    <X size={16} />
                  </button>
                </div>
                {renderNavGroups(false, () => setMobileMenuOpen(false))}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <main className="flex-1 w-full px-5 py-4">
          <Outlet />
        </main>

        <footer className="border-t border-[var(--border-color)] py-3 px-6 text-center text-[11px] text-[var(--text-muted)]">
          © {new Date().getFullYear()} × {subscription?.organizationName || "HMQ Shoes Venture"} Manufacturing ERP • Powered by Techezy Hub
        </footer>
        {renderLiveAlertDrawer()}
      </div>
    );
  }

  // ================= SIDEBAR LAYOUT (Exact h-16 Aligned Header Line) =================
  return (
    <div className="min-h-screen flex">
      <aside
        className={`hidden lg:flex shrink-0 flex-col border-r border-[var(--border-color)] bg-[var(--bg-card)] sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? "w-[74px]" : "w-64"
        }`}
      >
        {/* Exact h-16 matches top header border line pixel-to-pixel */}
        <div className={`h-16 shrink-0 px-4 border-b border-[var(--border-color)] flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
          <BrandBadge compact={sidebarCollapsed} />
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse Sidebar"
              className="h-7 w-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="pt-2.5 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand Sidebar"
              className="h-7 w-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {renderNavGroups(sidebarCollapsed)}

        <div className="p-3 border-t border-[var(--border-color)]">
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center p-2" : "gap-3 p-2.5"} rounded-2xl bg-[var(--bg-subtle)]`}>
            <div className="h-8 w-8 shrink-0 rounded-full bg-[#2563EB]/18 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center font-heading font-bold text-xs">
              {user?.fullName?.slice(0, 2).toUpperCase() || "HQ"}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">{user?.fullName || "Operator"}</div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  {user?.role?.name || "Staff"} {user?.employeeCode ? `• ${user.employeeCode}` : ""}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 bg-black/45 backdrop-blur-xs" />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              className="relative z-10 w-64 bg-[var(--bg-card)] border-r border-[var(--border-color)] h-full flex flex-col"
            >
              <div className="h-16 px-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <BrandBadge />
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg text-[var(--text-muted)]">
                  <X size={16} />
                </button>
              </div>
              {renderNavGroups(false, () => setMobileMenuOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Exact h-16 aligned with Sidebar header line */}
        <header className="sticky top-0 z-20 h-16 shrink-0 border-b border-[var(--border-color)] bg-[var(--bg-card)]/90 backdrop-blur-md px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)] min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden h-9 w-9 rounded-xl border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)]"
            >
              <Menu size={16} />
            </button>
            <span className="inline-block h-2 w-2 rounded-full bg-[#2563EB] shrink-0" />
            <span className="truncate font-semibold text-[var(--text-secondary)]">
              {subscription?.organizationName || "HMQ Shoes Venture"} • {subscription?.planName || "Trial"}
            </span>
          </div>
          <ControlCluster />
        </header>

        <main className="flex-1 w-full px-5 py-4">
          <Outlet />
        </main>

        <footer className="border-t border-[var(--border-color)] py-3 px-6 text-center text-[11px] text-[var(--text-muted)]">
          © {new Date().getFullYear()} × {subscription?.organizationName || "HMQ Shoes Venture"} Manufacturing ERP • Powered by Techezy Hub
        </footer>
      </div>
      {renderLiveAlertDrawer()}
    </div>
  );
};