import { useId } from "react";
import { cn } from "../../utils/cn.js";

export function Textarea({
  label,
  error,
  hint,
  required = false,
  rows = 3,
  id,
  className = "",
  containerClassName = "",
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-sm font-medium text-ink-primary"
        >
          {label}
          {required && <span className="ml-0.5 text-status-error">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? errorId : hint ? hintId : undefined
        }
        className={cn(
          "w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink-primary",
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
