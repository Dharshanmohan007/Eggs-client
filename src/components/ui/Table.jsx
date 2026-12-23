import { cn } from "../../utils/cn.js";
import { Alert } from "./Alert.jsx";
import { Button } from "./Button.jsx";
import { EmptyState } from "./EmptyState.jsx";
import { Spinner } from "./Spinner.jsx";

export function Table({
  columns = [],
  rows = [],
  keyField = "_id",
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "There are no matching records to display right now.",
  onRowClick,
  className = "",
}) {
  if (loading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-md border border-line bg-surface p-8">
        <div className="flex items-center gap-3 text-sm text-ink-secondary">
          <Spinner size="md" />
          <span>Loading data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        variant="error"
        title="Failed to load records"
        action={
          onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )
        }
      >
        {typeof error === "string" ? error : error.message}
      </Alert>
    );
  }

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-md border border-line bg-surface",
        className
      )}
    >
      <table className="min-w-full divide-y divide-line text-left text-sm">
        <thead className="bg-surface-subtle">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-secondary whitespace-nowrap",
                  col.align === "right" && "text-right",
                  col.headerClassName
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-surface">
          {rows.map((row, rowIndex) => (
            <tr
              key={row[keyField] ?? rowIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                onRowClick &&
                  "cursor-pointer transition-colors hover:bg-surface-subtle"
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-ink-primary align-middle",
                    col.align === "right" && "text-right tabular-nums",
                    col.cellClassName
                  )}
                >
                  {col.render ? col.render(row) : row[col.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablePagination({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  onPageChange,
}) {
  if (totalPages <= 1 && totalItems === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-secondary">
      <span className="tabular-nums">
        Page {page} of {Math.max(1, totalPages)} ({totalItems} total)
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
