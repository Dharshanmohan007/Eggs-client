import { useId } from "react";
import { cn } from "../../utils/cn.js";

export function Select({
  label,
  error,
  hint,
  required = false,
  options = [],
  placeholder,
  id,
  className = "",
  containerClassName = "",
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-ink-primary"
        >
          {label}
          {required && <span className="ml-0.5 text-status-error">*</span>}
        </label>
      )}
      <select
        id={selectId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? errorId : hint ? hintId : undefined
        }
        className={cn(
          "min-h-10 w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink-primary",
          "focus:border-brand-primary focus:outline-none",
          "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60",
          error ? "border-status-error" : "border-line-strong",
          className
        )}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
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
