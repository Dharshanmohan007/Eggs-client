import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "../../utils/cn.js";

const VARIANT_CONFIG = {
  info: {
    container: "bg-status-info-bg border-status-info-border text-ink-primary",
    iconClass: "text-status-info",
    Icon: Info,
  },
  success: {
    container: "bg-status-success-bg border-status-success-border text-ink-primary",
    iconClass: "text-status-success",
    Icon: CheckCircle2,
  },
  warning: {
    container: "bg-status-warning-bg border-status-warning-border text-ink-primary",
    iconClass: "text-status-warning",
    Icon: AlertTriangle,
  },
  error: {
    container: "bg-status-error-bg border-status-error-border text-ink-primary",
    iconClass: "text-status-error",
    Icon: AlertCircle,
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  action,
  className = "",
}) {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const Icon = config.Icon;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-md border px-4 py-3 text-sm",
        config.container,
        className
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", config.iconClass)} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink-primary">{title}</p>}
        {children && <div className="text-ink-secondary">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
