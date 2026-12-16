import React from "react";
import { useAuth } from "@/context/AuthContext";
import { NoPermissionPage } from "@/components/NoPermissionPage";

interface PermissionGuardProps {
  permission: string;
  moduleKey?: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  moduleKey,
  children,
  fallback,
}) => {
  const { hasPermission, hasModuleAccess, initializing } = useAuth();

  if (initializing) return null;

  const resolvedModule = moduleKey || (permission.includes(".") ? permission.split(".")[0] : undefined);

  if (resolvedModule && !hasModuleAccess(resolvedModule)) {
    if (fallback !== undefined) return <>{fallback}</>;
    return <NoPermissionPage requiredPermission={permission} mode="plan-locked" lockedModule={resolvedModule} />;
  }

  if (!hasPermission(permission)) {
    if (fallback !== undefined) return <>{fallback}</>;
    return <NoPermissionPage requiredPermission={permission} />;
  }

  return <>{children}</>;
};
