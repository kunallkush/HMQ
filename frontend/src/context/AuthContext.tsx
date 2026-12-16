import { useToast } from "@/context/ToastContext";
import React, { createContext, useContext, useEffect, useState } from "react";
import { authService } from "@/services/auth.service";

export interface SubscriptionInfo {
  _id?: string;
  tenantKey: string;
  clientCode?: string;
  organizationName: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  city?: string;
  planCode: "STARTER" | "GROWTH" | "ENTERPRISE";
  planName: string;
  tagline?: string;
  badge?: string;
  status: string;
  suspensionReason?: string;
  isExpired: boolean;
  billingCycle: "monthly" | "yearly";
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
  allowedModules: string[];
  enabledModuleOverrides: string[];
  disabledModuleOverrides: string[];
  limits: {
    maxUsers: number;
    maxMachines: number;
    maxMonthlyOrders: number;
    maxRawMaterials: number;
    storageMb: number;
  };
  features: Record<string, boolean>;
  providerPaymentConfig?: {
    providerName: string;
    upiId: string;
    upiPayeeName: string;
    qrImageUrl?: string;
    supportPhone?: string;
    supportEmail?: string;
    paymentInstructions?: string;
  };
  paymentRequests?: any[];
  billingHistory?: any[];
}

export interface AuthUser {
  id: string;
  _id?: string;
  employeeCode?: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  department?: string;
  shift?: string;
  grantedPermissions?: string[];
  revokedPermissions?: string[];
  effectivePermissions?: string[];
  subscription?: SubscriptionInfo | null;
  role: {
    _id: string;
    name: string;
    permissions?: Array<{ _id: string; name: string } | string>;
  };
}

interface AuthContextValue {
  user: AuthUser | null;
  subscription: SubscriptionInfo | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isProviderSuperAdmin: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSubscription: (sub: SubscriptionInfo) => void;
  hasModuleAccess: (moduleKey?: string) => boolean;
  hasFeature: (featureKey: string) => boolean;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toast = useToast();
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem("jsa_access_token")
  );

  const [user, setUser] = useState<AuthUser | null>(() => {
    const token = localStorage.getItem("jsa_access_token");
    if (!token) return null;
    const raw = localStorage.getItem("jsa_crm_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(() => {
    const raw = localStorage.getItem("jsa_subscription");
    return raw ? JSON.parse(raw) : null;
  });

  const [initializing, setInitializing] = useState<boolean>(Boolean(accessToken));

  useEffect(() => {
    if (!accessToken) {
      setUser(null);
      setInitializing(false);
      return;
    }

    authService
      .getMe()
      .then((profile) => {
        if (profile) {
          setUser((prev) => ({ ...prev, ...profile }));
          localStorage.setItem("jsa_crm_user", JSON.stringify(profile));
          if (profile.subscription) {
            setSubscription(profile.subscription);
            localStorage.setItem("jsa_subscription", JSON.stringify(profile.subscription));
          }
        }
      })
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem("jsa_access_token");
          localStorage.removeItem("jsa_crm_user");
          localStorage.removeItem("jsa_subscription");
          setAccessToken(null);
          setUser(null);
          setSubscription(null);
        }
      })
      .finally(() => {
        setInitializing(false);
      });
  }, [accessToken]);

  useEffect(() => {
    const onAuthExpired = (e: any) => {
      setAccessToken(null);
      setUser(null);
      if (e?.detail) toast.error(String(e.detail));
    };
    window.addEventListener("jsa:auth-expired", onAuthExpired);
    return () => window.removeEventListener("jsa:auth-expired", onAuthExpired);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    localStorage.setItem("jsa_access_token", data.accessToken);
    localStorage.setItem("jsa_crm_user", JSON.stringify(data.user));
    const sub = data.subscription || data.user?.subscription || null;
    if (sub) {
      localStorage.setItem("jsa_subscription", JSON.stringify(sub));
      setSubscription(sub);
    }
    setAccessToken(data.accessToken);
    setUser(data.user);
  };

  const logout = async () => {
    await authService.logout();
    localStorage.removeItem("jsa_access_token");
    localStorage.removeItem("jsa_crm_user");
    localStorage.removeItem("jsa_subscription");
    setAccessToken(null);
    setUser(null);
    setSubscription(null);
  };

  const refreshSubscription = (sub: SubscriptionInfo) => {
    setSubscription(sub);
    localStorage.setItem("jsa_subscription", JSON.stringify(sub));
  };

  const isProviderSuperAdmin = String(user?.role?.name || "").toLowerCase() === "super admin";

  const hasModuleAccess = (moduleKey?: string) => {
    if (!moduleKey) return true;
    if (isProviderSuperAdmin) return true;
    if (moduleKey === "saas-provider") return false;
    if (!subscription || !Array.isArray(subscription.allowedModules)) return true;
    if (subscription.isExpired && moduleKey !== "subscription") {
      return false;
    }
    return subscription.allowedModules.includes(moduleKey);
  };

  const hasFeature = (featureKey: string) => {
    if (isProviderSuperAdmin) return true;
    if (!subscription?.features) return true;
    return Boolean(subscription.features[featureKey]);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    if (isProviderSuperAdmin) return true;

    const modKey = perm.includes(".") ? perm.split(".")[0] : undefined;
    if (modKey === "saas-provider") return false;
    if (modKey && !hasModuleAccess(modKey)) {
      return false;
    }

    const roleName = String(user.role?.name || "").toLowerCase();
    if (roleName === "admin/owner") return true;

    if (Array.isArray(user.effectivePermissions)) {
      return user.effectivePermissions.includes("*") || user.effectivePermissions.includes(perm);
    }

    const rolePerms = (user.role?.permissions || []).map((p) =>
      typeof p === "object" ? p.name : String(p)
    );
    const granted = user.grantedPermissions || [];
    const revoked = new Set(user.revokedPermissions || []);
    const merged = new Set([...rolePerms, ...granted]);
    for (const r of revoked) merged.delete(r);
    return merged.has(perm);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        subscription,
        accessToken,
        isAuthenticated: Boolean(accessToken),
        isProviderSuperAdmin,
        initializing,
        login,
        logout,
        refreshSubscription,
        hasModuleAccess,
        hasFeature,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
