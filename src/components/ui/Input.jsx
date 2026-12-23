import { useId } from "react";
import { cn } from "../../utils/cn.js";

export function Input({
  label,
  error,
  hint,
  required = false,
  id,
  className = "",
  containerClassName = "",
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-ink-primary"
        >
          {label}
          {required && <span className="ml-0.5 text-status-error">*</span>}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? errorId : hint ? hintId : undefined
        }
        className={cn(
          "min-h-10 w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink-primary",
          "placeholder:text-ink-muted focus:border-brand-primary focus:outline-none",
          "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60",
          error ? "border-status-error" : "border-line-strong",
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-status-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
