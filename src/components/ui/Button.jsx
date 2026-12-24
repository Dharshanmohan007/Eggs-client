import { cn } from "../../utils/cn.js";
import { Spinner } from "./Spinner.jsx";

const VARIANT_CLASSES = {
  primary:
    "bg-brand-accent text-brand-accent-fg border border-brand-accent hover:bg-brand-accent-hover shadow-xs",
  secondary:
    "bg-brand-primary text-brand-primary-fg border border-brand-primary hover:bg-brand-primary-hover shadow-xs",
  success:
    "bg-brand-secondary text-brand-secondary-fg border border-brand-secondary hover:bg-brand-secondary-hover shadow-xs",
  outline:
    "bg-surface text-ink-primary border border-line-strong hover:bg-surface-subtle",
  ghost:
    "bg-transparent text-ink-primary border border-transparent hover:bg-surface-muted",
  danger:
    "bg-status-error text-brand-primary-fg border border-status-error hover:opacity-90 shadow-xs",
};

const SIZE_CLASSES = {
  sm: "px-3 py-1.5 text-xs min-h-8",
  md: "px-4 py-2 text-sm min-h-10",
  lg: "px-5 py-2.5 text-sm min-h-11",
};

export function Button({
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  className = "",
  children,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent",
        "disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {loading && <Spinner size="sm" label="Submitting" />}
      {children}
    </button>
  );
}
