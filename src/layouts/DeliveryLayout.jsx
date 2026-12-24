import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bell, History, Home, LogOut, PackageCheck, Truck, User } from "lucide-react";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.js";
import { cn } from "../utils/cn.js";

const DELIVERY_NAV_ITEMS = [
  { label: "Home", to: ROUTES.DELIVERY_DASHBOARD, icon: Home },
  { label: "My Deliveries", to: ROUTES.DELIVERY_ASSIGNMENTS, icon: PackageCheck },
  { label: "History", to: ROUTES.DELIVERY_HISTORY, icon: History },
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
    <div className="flex min-h-dvh bg-app-bg text-ink-primary">
      {/* Desktop Forest Green Sidebar matching Delivery Partner UI template */}
      <aside className="hidden w-60 shrink-0 bg-brand-primary text-brand-primary-fg md:block">
        <div className="sticky top-0 flex h-dvh flex-col">
          <div className="flex h-16 items-center gap-2.5 border-b border-white/15 px-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface text-xs font-bold text-brand-primary">
              GVE
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                Green Valley Eggs
              </p>
              <p className="truncate text-[11px] text-white/80">
                Delivery Partner
              </p>
            </div>
          </div>

          <nav
            aria-label="Delivery desktop navigation"
            className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
          >
            {DELIVERY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-surface text-brand-primary font-semibold shadow-xs"
                        : "text-white/90 hover:bg-white/12 hover:text-white"
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-white/15 p-3">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-2.5 rounded-md bg-white/10 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>{loggingOut ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-surface">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-xs font-bold text-brand-primary-fg md:hidden">
                GVE
              </span>
              <div className="flex items-center gap-2 min-w-0">
                <Truck className="hidden h-4 w-4 shrink-0 text-brand-primary md:block" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold leading-tight text-ink-primary">
                    Delivery Partner Portal
                  </p>
                  <p className="truncate text-xs leading-tight text-ink-secondary md:hidden">
                    {user ? user.fullName : "Delivery Portal"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {user && (
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-brand-accent-subtle text-[11px] font-bold text-status-warning">
                    {(user.fullName || "D").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-xs font-medium text-ink-primary">
                    {user.fullName}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Sign out"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-status-error-border bg-status-error-bg px-2.5 py-1.5 text-xs font-medium text-status-error hover:brightness-95 disabled:opacity-50 md:hidden cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {loggingOut ? "Signing out..." : "Logout"}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom tab navigation with accessible touch targets */}
      <nav
        aria-label="Delivery mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface md:hidden"
      >
        <div className="grid grid-cols-5">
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
                      ? "bg-brand-primary-subtle font-semibold text-brand-primary"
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
