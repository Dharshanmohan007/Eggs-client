import { cn } from "../../utils/cn.js";

const SIZE_CLASSES = {
  sm: "h-4 w-4 border-2",
  md: "h-5 w-5 border-2",
  lg: "h-7 w-7 border-[3px]",
};

export function Spinner({ size = "md", label = "Loading", className = "" }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        "inline-block animate-spin rounded-full border-line-strong border-t-brand-primary",
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    />
  );
}
