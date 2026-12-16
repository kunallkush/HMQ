import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { AlertProvider } from "@/context/AlertContext";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/RouteGuards";
import { PermissionGuard } from "@/components/PermissionGuard";
import { MainShell } from "@/layouts/MainShell";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { RawMaterialsPage } from "@/pages/RawMaterialsPage";
import { SuppliersPage } from "@/pages/SuppliersPage";
import { PurchaseOrdersPage } from "@/pages/PurchaseOrdersPage";
import { StockInPage } from "@/pages/StockInPage";
import { StockOutPage } from "@/pages/StockOutPage";
import { StockLedgerPage } from "@/pages/StockLedgerPage";
import { CustomerOrdersPage } from "@/pages/CustomerOrdersPage";
import { ProductionPlansPage } from "@/pages/ProductionPlansPage";
import { JobCardsPage } from "@/pages/JobCardsPage";
import { ShiftClosingsPage } from "@/pages/ShiftClosingsPage";
import { PackingPage } from "@/pages/PackingPage";
import { DispatchPage } from "@/pages/DispatchPage";
import { PlantMastersPage } from "@/pages/PlantMastersPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { UsersPage } from "@/pages/UsersPage";
import { RolesPage } from "@/pages/RolesPage";
import { FactorySettingsPage } from "@/pages/FactorySettingsPage";
import { AuditLogsPage } from "@/pages/AuditLogsPage";
import { SubscriptionPage } from "@/pages/SubscriptionPage";
import { ProviderConsolePage } from "@/pages/ProviderConsolePage";

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AlertProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route element={<MainShell />}>
                    <Route path="/" element={<PermissionGuard moduleKey="dashboard" permission="dashboard.view"><DashboardPage /></PermissionGuard>} />
                    <Route path="/raw-materials" element={<PermissionGuard moduleKey="raw-materials" permission="raw-materials.view"><RawMaterialsPage /></PermissionGuard>} />
                    <Route path="/suppliers" element={<PermissionGuard moduleKey="suppliers" permission="suppliers.view"><SuppliersPage /></PermissionGuard>} />
                    <Route path="/purchase-orders" element={<PermissionGuard moduleKey="purchase-orders" permission="purchase-orders.view"><PurchaseOrdersPage /></PermissionGuard>} />
                    <Route path="/stock-in" element={<PermissionGuard moduleKey="stock-in" permission="stock-in.view"><StockInPage /></PermissionGuard>} />
                    <Route path="/stock-out" element={<PermissionGuard moduleKey="stock-out" permission="stock-out.view"><StockOutPage /></PermissionGuard>} />
                    <Route path="/stock-ledger" element={<PermissionGuard moduleKey="stock-ledger" permission="stock-ledger.view"><StockLedgerPage /></PermissionGuard>} />
                    <Route path="/customer-orders" element={<PermissionGuard moduleKey="customer-orders" permission="customer-orders.view"><CustomerOrdersPage /></PermissionGuard>} />
                    <Route path="/production-plans" element={<PermissionGuard moduleKey="production-plans" permission="production-plans.view"><ProductionPlansPage /></PermissionGuard>} />
                    <Route path="/job-cards" element={<PermissionGuard moduleKey="job-cards" permission="job-cards.view"><JobCardsPage /></PermissionGuard>} />
                    <Route path="/shift-closings" element={<PermissionGuard moduleKey="shift-closings" permission="shift-closings.view"><ShiftClosingsPage /></PermissionGuard>} />
                    <Route path="/packing" element={<PermissionGuard moduleKey="packing" permission="packing.view"><PackingPage /></PermissionGuard>} />
                    <Route path="/dispatch" element={<PermissionGuard moduleKey="dispatch" permission="dispatch.view"><DispatchPage /></PermissionGuard>} />
                    <Route path="/masters" element={<PermissionGuard moduleKey="masters" permission="masters.view"><PlantMastersPage /></PermissionGuard>} />
                    <Route path="/reports" element={<PermissionGuard moduleKey="reports" permission="reports.view"><ReportsPage /></PermissionGuard>} />
                    <Route path="/users" element={<PermissionGuard moduleKey="users" permission="users.view"><UsersPage /></PermissionGuard>} />
                    <Route path="/roles" element={<PermissionGuard moduleKey="roles" permission="roles.view"><RolesPage /></PermissionGuard>} />
                    <Route path="/settings" element={<PermissionGuard moduleKey="settings" permission="settings.view"><FactorySettingsPage /></PermissionGuard>} />
                    <Route path="/audit-logs" element={<PermissionGuard moduleKey="audit-logs" permission="audit-logs.view"><AuditLogsPage /></PermissionGuard>} />
                    <Route path="/subscription" element={<PermissionGuard moduleKey="subscription" permission="subscription.view"><SubscriptionPage /></PermissionGuard>} />
                    <Route path="/provider-console" element={<PermissionGuard moduleKey="saas-provider" permission="saas-provider.view"><ProviderConsolePage /></PermissionGuard>} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AlertProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
