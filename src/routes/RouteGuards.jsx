import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../components/ui/index.js";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.js";
import { getDashboardRouteForRole } from "../utils/authHelpers.js";

function FullscreenAuthCheck() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-app-bg p-4">
      <div className="flex items-center gap-3 text-sm text-ink-secondary">
        <Spinner size="md" label="Verifying session" />
        <span>Verifying session...</span>
      </div>
    </div>
  );
}

export function ProtectedRoute({
  allowedRoles = null,
  allowMustChangePassword = false,
}) {
  const { user, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <FullscreenAuthCheck />;
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (user.mustChangePassword && !allowMustChangePassword) {
    return <Navigate to={ROUTES.CHANGE_PASSWORD} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <FullscreenAuthCheck />;
  }

  if (user) {
    if (user.mustChangePassword) {
      return <Navigate to={ROUTES.CHANGE_PASSWORD} replace />;
    }
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}
