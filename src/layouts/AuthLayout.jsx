import { Link, Outlet } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-app-bg text-ink-primary">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to={ROUTES.LOGIN}
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-ink-primary"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary text-xs font-bold text-brand-primary-fg shadow-xs">
              GVE
            </span>
            <div>
              <span className="block leading-tight text-ink-primary">
                Green Valley Eggs
              </span>
              <span className="block text-[11px] font-medium text-brand-primary">
                Farm to Shop Distribution
              </span>
            </div>
          </Link>
          <span className="hidden rounded-md border border-line bg-brand-accent-subtle px-2.5 py-1 text-xs font-medium text-status-warning sm:inline-block">
            Operations &amp; Delivery Portal
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface px-4 py-3 text-center text-xs text-ink-muted">
        Green Valley Eggs Distribution Management System
      </footer>
    </div>
  );
}
