import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bell, Home, LogOut, PackageCheck, User } from "lucide-react";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.js";
import { cn } from "../utils/cn.js";

const DELIVERY_NAV_ITEMS = [
  { label: "Home", to: ROUTES.DELIVERY_DASHBOARD, icon: Home },
  { label: "My Deliveries", to: ROUTES.DELIVERY_ASSIGNMENTS, icon: PackageCheck },
  { label: "Notifications", to: ROUTES.DELIVERY_NOTIFICATIONS, icon: Bell },
  { label: "Profile", to: ROUTES.DELIVERY_PROFILE, icon: User },
];

export function DeliveryLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-app-bg text-ink-primary">
      {/* Top bar: optimized for mobile and desktop */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-line-strong bg-surface-subtle text-xs font-bold">
              GVE
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-ink-primary">
                Green Valley Eggs
              </p>
              <p className="truncate text-xs leading-tight text-ink-secondary">
                {user ? user.fullName : "Delivery Portal"}
              </p>
            </div>
          </div>

          {/* Desktop navigation + logout */}
          <div className="flex items-center gap-2">
            <nav
              aria-label="Delivery desktop navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {DELIVERY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-brand-primary text-brand-primary-fg"
                          : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Sign out"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink-primary disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">
                {loggingOut ? "Signing out..." : "Logout"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main content padded for mobile bottom bar */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 pb-24 md:pb-8">
        <Outlet />
      </main>

      {/* Mobile bottom tab navigation with large touch targets */}
      <nav
        aria-label="Delivery mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface md:hidden"
      >
        <div className="grid grid-cols-4">
          {DELIVERY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors",
                    isActive
                      ? "bg-surface-subtle font-semibold text-brand-primary"
                      : "text-ink-secondary hover:text-ink-primary"
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
