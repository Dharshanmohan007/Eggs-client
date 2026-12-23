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
            <span className="flex h-8 w-8 items-center justify-center rounded border border-line-strong bg-surface-subtle text-xs font-bold">
              GVE
            </span>
            <span>Green Valley Eggs</span>
          </Link>
          <span className="text-xs text-ink-secondary">
            Distribution Management System
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface px-4 py-3 text-center text-xs text-ink-muted">
        Green Valley Eggs Operations Portal
      </footer>
    </div>
  );
}
