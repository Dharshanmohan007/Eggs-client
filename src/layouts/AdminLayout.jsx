import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Boxes,
  CheckSquare,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Settings,
  ShieldCheck,
  Store,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import { ROUTES } from "../constants/routes.js";
import { useAuth } from "../hooks/useAuth.js";
import { notificationService } from "../services/notificationService.js";
import { cn } from "../utils/cn.js";

const ADMIN_NAV_ITEMS = [
  { label: "Dashboard", to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
  { label: "Inventory", to: ROUTES.ADMIN_INVENTORY, icon: Boxes },
  { label: "Shops", to: ROUTES.ADMIN_SHOPS, icon: Store },
  {
    label: "Delivery Personnel",
    to: ROUTES.ADMIN_DELIVERY_PERSONNEL,
    icon: Users,
  },
  { label: "Deliveries", to: ROUTES.ADMIN_DELIVERIES, icon: Truck },
  {
    label: "Reconciliations",
    to: ROUTES.ADMIN_RECONCILIATIONS,
    icon: ClipboardList,
  },
  {
    label: "Payment Verification",
    to: ROUTES.ADMIN_PAYMENTS,
    icon: CheckSquare,
  },
  {
    label: "Returns & Closure",
    to: ROUTES.ADMIN_RETURNS,
    icon: RotateCcw,
  },
  { label: "Reports", to: ROUTES.ADMIN_REPORTS, icon: FileBarChart2 },
  { label: "Notifications", to: ROUTES.ADMIN_NOTIFICATIONS, icon: Bell },
  { label: "Audit Logs", to: ROUTES.ADMIN_AUDIT_LOGS, icon: ShieldCheck },
  { label: "Users & Access", to: ROUTES.ADMIN_SETTINGS, icon: Settings },
  { label: "Profile", to: ROUTES.ADMIN_PROFILE, icon: User },
];

function SidebarContent({ onNavigate, onLogout, loggingOut, unreadCount }) {
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-16 items-center gap-2.5 border-b border-line px-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-xs font-bold text-brand-primary-fg">
          GVE
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-primary">
            Green Valley Eggs
          </p>
          <p className="truncate text-[11px] font-medium text-brand-primary">
            Farm to Shop Distribution
          </p>
        </div>
      </div>

      <div className="px-3 pt-3 pb-1">
        <div className="flex items-center gap-2 rounded-md bg-brand-accent px-3 py-2 text-xs font-semibold text-brand-accent-fg shadow-xs">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Admin Portal</span>
        </div>
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
      >
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const showBadge =
            item.to === ROUTES.ADMIN_NOTIFICATIONS && unreadCount > 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-primary text-brand-primary-fg shadow-xs"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary"
                )
              }
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {showBadge && (
                <span className="rounded-full bg-brand-accent px-1.5 py-0.5 text-[11px] font-semibold text-brand-accent-fg tabular-nums">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 rounded-md border border-status-error-border bg-status-error-bg px-3 py-2 text-sm font-medium text-status-error transition-colors hover:brightness-95 disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;

    notificationService
      .listNotifications({ isRead: "false", limit: 1 })
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {
        // Keep current unread indicator silently if polling fails
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setMobileMenuOpen(false);
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-dvh bg-app-bg text-ink-primary">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:block">
        <div className="sticky top-0 h-dvh">
          <SidebarContent
            onLogout={handleLogout}
            loggingOut={loggingOut}
            unreadCount={unreadCount}
          />
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-3.5 right-3 rounded p-1 text-ink-secondary hover:bg-surface-muted hover:text-ink-primary cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              onNavigate={() => setMobileMenuOpen(false)}
              onLogout={handleLogout}
              loggingOut={loggingOut}
              unreadCount={unreadCount}
            />
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md border border-line p-2 text-ink-primary hover:bg-surface-muted lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-ink-secondary">
              <ClipboardList className="h-4 w-4" />
              <span className="font-medium text-ink-primary">
                Warehouse & Distribution Control
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-ink-secondary">
            {user && (
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-brand-accent-subtle text-[11px] font-bold text-status-warning">
                  {(user.fullName || "A").slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline font-medium text-ink-primary">
                  {user.fullName}
                </span>
                <span className="hidden sm:inline rounded-md border border-line bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                  Admin
                </span>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
