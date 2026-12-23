import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { PhasePendingView } from "../components/common/PhasePendingView.jsx";
import { ROUTES } from "../constants/routes.js";
import { AdminLayout } from "../layouts/AdminLayout.jsx";
import { AuthLayout } from "../layouts/AuthLayout.jsx";
import { DeliveryLayout } from "../layouts/DeliveryLayout.jsx";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage.jsx";
import { AdminProfilePage } from "../pages/admin/AdminProfilePage.jsx";
import { AdminSettingsPage } from "../pages/admin/AdminSettingsPage.jsx";
import { AuditLogsPage } from "../pages/admin/AuditLogsPage.jsx";
import { DeliveriesListPage } from "../pages/admin/DeliveriesListPage.jsx";
import { DeliveryCreatePage } from "../pages/admin/DeliveryCreatePage.jsx";
import { DeliveryDetailPage } from "../pages/admin/DeliveryDetailPage.jsx";
import { DeliveryPersonnelDetailPage } from "../pages/admin/DeliveryPersonnelDetailPage.jsx";
import { DeliveryPersonnelListPage } from "../pages/admin/DeliveryPersonnelListPage.jsx";
import { InventoryDetailPage } from "../pages/admin/InventoryDetailPage.jsx";
import { InventoryListPage } from "../pages/admin/InventoryListPage.jsx";
import { NotificationsPage } from "../pages/admin/NotificationsPage.jsx";
import { PaymentVerificationPage } from "../pages/admin/PaymentVerificationPage.jsx";
import { ReconciliationsListPage } from "../pages/admin/ReconciliationsListPage.jsx";
import { ShopCreatePage } from "../pages/admin/ShopCreatePage.jsx";
import { ShopDetailPage } from "../pages/admin/ShopDetailPage.jsx";
import { ShopsListPage } from "../pages/admin/ShopsListPage.jsx";
import { DeliveryActivePage } from "../pages/delivery/DeliveryActivePage.jsx";
import { DeliveryAssignmentsPage } from "../pages/delivery/DeliveryAssignmentsPage.jsx";
import { DeliveryDashboardPage } from "../pages/delivery/DeliveryDashboardPage.jsx";
import { DeliveryOrderDetailPage } from "../pages/delivery/DeliveryOrderDetailPage.jsx";
import { DeliveryPaymentPage } from "../pages/delivery/DeliveryPaymentPage.jsx";
import { DeliveryReconciliationPage } from "../pages/delivery/DeliveryReconciliationPage.jsx";
import { AdminSignupPage } from "../pages/auth/AdminSignupPage.jsx";
import { DeliverySignupPage } from "../pages/auth/DeliverySignupPage.jsx";
import { ForcePasswordChangePage } from "../pages/auth/ForcePasswordChangePage.jsx";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage.jsx";
import { LoginPage } from "../pages/auth/LoginPage.jsx";
import { PendingApprovalPage } from "../pages/auth/PendingApprovalPage.jsx";
import { ResetPasswordPage } from "../pages/auth/ResetPasswordPage.jsx";
import { SignupChoicePage } from "../pages/auth/SignupChoicePage.jsx";
import { NotFoundPage } from "../pages/NotFoundPage.jsx";
import { ADMIN_ROLES, ROLES } from "../utils/authHelpers.js";
import { ProtectedRoute, PublicOnlyRoute } from "./RouteGuards.jsx";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={ROUTES.LOGIN} replace />} />

        {/* Public authentication routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.SIGNUP} element={<SignupChoicePage />} />
            <Route
              path={ROUTES.SIGNUP_DELIVERY}
              element={<DeliverySignupPage />}
            />
            <Route
              path={ROUTES.PENDING_APPROVAL}
              element={<PendingApprovalPage />}
            />
            <Route
              path={ROUTES.FORGOT_PASSWORD}
              element={<ForgotPasswordPage />}
            />
            <Route
              path={ROUTES.RESET_PASSWORD}
              element={<ResetPasswordPage />}
            />
          </Route>
        </Route>

        {/* Admin signup handles both unauthenticated invite redemption and authenticated SUPER_ADMIN invitation issuance */}
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.SIGNUP_ADMIN} element={<AdminSignupPage />} />
        </Route>

        {/* Authenticated password change route (required for seeded first-login accounts) */}
        <Route element={<ProtectedRoute allowMustChangePassword />}>
          <Route element={<AuthLayout />}>
            <Route
              path={ROUTES.CHANGE_PASSWORD}
              element={<ForcePasswordChangePage />}
            />
          </Route>
        </Route>

        {/* Admin portal routes */}
        <Route element={<ProtectedRoute allowedRoles={ADMIN_ROLES} />}>
          <Route element={<AdminLayout />}>
            <Route
              path={ROUTES.ADMIN_DASHBOARD}
              element={<AdminDashboardPage />}
            />
            <Route
              path={ROUTES.ADMIN_INVENTORY}
              element={<InventoryListPage />}
            />
            <Route
              path={ROUTES.ADMIN_INVENTORY_DETAIL}
              element={<InventoryDetailPage />}
            />
            <Route path={ROUTES.ADMIN_SHOPS} element={<ShopsListPage />} />
            <Route
              path={ROUTES.ADMIN_SHOPS_CREATE}
              element={<ShopCreatePage />}
            />
            <Route
              path={ROUTES.ADMIN_SHOPS_DETAIL}
              element={<ShopDetailPage />}
            />
            <Route
              path={ROUTES.ADMIN_DELIVERY_PERSONNEL}
              element={<DeliveryPersonnelListPage />}
            />
            <Route
              path={ROUTES.ADMIN_DELIVERY_PERSONNEL_PENDING}
              element={
                <DeliveryPersonnelListPage
                  defaultStatus="PENDING_APPROVAL"
                  pendingOnlyView
                />
              }
            />
            <Route
              path={ROUTES.ADMIN_DELIVERY_PERSONNEL_DETAIL}
              element={<DeliveryPersonnelDetailPage />}
            />
            <Route
              path={ROUTES.ADMIN_DELIVERIES}
              element={<DeliveriesListPage />}
            />
            <Route
              path={ROUTES.ADMIN_DELIVERIES_CREATE}
              element={<DeliveryCreatePage />}
            />
            <Route
              path={ROUTES.ADMIN_DELIVERIES_DETAIL}
              element={<DeliveryDetailPage />}
            />
            <Route
              path={ROUTES.ADMIN_RECONCILIATIONS}
              element={<ReconciliationsListPage />}
            />
            <Route
              path={ROUTES.ADMIN_PAYMENTS}
              element={<PaymentVerificationPage />}
            />
            <Route
              path={ROUTES.ADMIN_REPORTS}
              element={
                <PhasePendingView
                  title="Operational Reports"
                  description="Delivery, inventory movement, personnel, and payment reports"
                  phaseLabel="Phase 8"
                />
              }
            />
            <Route
              path={ROUTES.ADMIN_NOTIFICATIONS}
              element={<NotificationsPage />}
            />
            <Route
              path={ROUTES.ADMIN_AUDIT_LOGS}
              element={<AuditLogsPage />}
            />
            <Route
              path={ROUTES.ADMIN_SETTINGS}
              element={<AdminSettingsPage />}
            />
            <Route
              path={ROUTES.ADMIN_PROFILE}
              element={<AdminProfilePage />}
            />
          </Route>
        </Route>

        {/* Delivery personnel mobile-first portal routes */}
        <Route
          element={<ProtectedRoute allowedRoles={[ROLES.DELIVERY_PERSONNEL]} />}
        >
          <Route element={<DeliveryLayout />}>
            <Route
              path={ROUTES.DELIVERY_DASHBOARD}
              element={<DeliveryDashboardPage />}
            />
            <Route
              path={ROUTES.DELIVERY_ASSIGNMENTS}
              element={<DeliveryAssignmentsPage />}
            />
            <Route
              path={ROUTES.DELIVERY_ACTIVE}
              element={<DeliveryActivePage />}
            />
            <Route
              path={ROUTES.DELIVERY_DETAIL}
              element={<DeliveryOrderDetailPage />}
            />
            <Route
              path={ROUTES.DELIVERY_RECONCILIATION}
              element={<DeliveryReconciliationPage />}
            />
            <Route
              path={ROUTES.DELIVERY_PAYMENT}
              element={<DeliveryPaymentPage />}
            />
            <Route
              path={ROUTES.DELIVERY_HISTORY}
              element={
                <PhasePendingView
                  title="Delivery History"
                  description="Completed and closed delivery records"
                  phaseLabel="Phase 5"
                />
              }
            />
            <Route
              path={ROUTES.DELIVERY_NOTIFICATIONS}
              element={<NotificationsPage />}
            />
            <Route
              path={ROUTES.DELIVERY_PROFILE}
              element={
                <PhasePendingView
                  title="Driver Profile"
                  description="Profile summary, availability state, and password update"
                  phaseLabel="Phase 5"
                />
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
