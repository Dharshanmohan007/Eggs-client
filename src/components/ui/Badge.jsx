import { cn } from "../../utils/cn.js";

const TONE_CLASSES = {
  neutral: "bg-surface-muted text-ink-primary border-line-strong",
  success: "bg-status-success-bg text-status-success border-status-success-border",
  warning: "bg-status-warning-bg text-status-warning border-status-warning-border",
  error: "bg-status-error-bg text-status-error border-status-error-border",
  info: "bg-status-info-bg text-status-info border-status-info-border",
};

export function Badge({ tone = "neutral", className = "", children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
