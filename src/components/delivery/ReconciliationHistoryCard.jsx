import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/index.js";
import {
  formatDateTime,
  getReconciliationStatusTone,
} from "../../utils/deliveryStatus.js";

export function ReconciliationHistoryCard({ reconciliation }) {
  if (!reconciliation) return null;

  const submissions = reconciliation.submissions || [];
  const reviewHistory = reconciliation.reviewHistory || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Submission History ({submissions.length})
          </CardTitle>
          <CardDescription>
            Immutable historical record of every reconciliation submission and review decision.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {submissions.map((sub) => {
            const decisionStatus = sub.reviewDecision?.status || "PENDING";
            const tone =
              decisionStatus === "APPROVED"
                ? "success"
                : decisionStatus === "RETURNED_FOR_CORRECTION"
                ? "warning"
                : decisionStatus === "REJECTED"
                ? "error"
                : "info";

            return (
              <div
                key={sub.submissionNumber}
                className="rounded-md border border-line bg-surface-subtle p-3.5 text-sm space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-primary">
                      Submission #{sub.submissionNumber}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {formatDateTime(sub.submittedAt)}
                      {sub.submittedBy?.fullName
                        ? ` · By ${sub.submittedBy.fullName}`
                        : ""}
                    </p>
                  </div>
                  <Badge tone={tone}>
                    {decisionStatus === "PENDING"
                      ? "PENDING REVIEW"
                      : decisionStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded border border-line bg-surface px-2.5 py-1.5">
                    <span className="text-ink-secondary">Dispatched: </span>
                    <strong className="text-ink-primary">
                      {Number(sub.totals?.dispatchedEggs || 0).toLocaleString()}
                    </strong>
                  </div>
                  <div className="rounded border border-line bg-surface px-2.5 py-1.5">
                    <span className="text-ink-secondary">Delivered: </span>
                    <strong className="text-ink-primary">
                      {Number(sub.totals?.deliveredEggs || 0).toLocaleString()}
                    </strong>
                  </div>
                  <div className="rounded border border-line bg-surface px-2.5 py-1.5">
                    <span className="text-ink-secondary">Undelivered: </span>
                    <strong className="text-ink-primary">
                      {Number(sub.totals?.undeliveredEggs || 0).toLocaleString()}
                    </strong>
                  </div>
                  <div className="rounded border border-line bg-surface px-2.5 py-1.5">
                    <span className="text-ink-secondary">Damaged: </span>
                    <strong className="text-ink-primary">
                      {Number(sub.totals?.damagedEggs || 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  {(sub.items || []).map((item) => (
                    <div
                      key={item.inventoryItem}
                      className="rounded border border-line bg-surface px-2.5 py-2 space-y-0.5"
                    >
                      <p className="font-medium text-ink-primary">
                        {item.itemNameSnapshot}: {item.deliveredEggs} delivered ·{" "}
                        {item.undeliveredEggs} undelivered · {item.damagedEggs}{" "}
                        damaged (out of {item.dispatchedEggs} eggs)
                      </p>
                      {item.undeliveredReason && (
                        <p className="text-ink-secondary">
                          Undelivered reason: {item.undeliveredReason}
                        </p>
                      )}
                      {item.damagedReason && (
                        <p className="text-ink-secondary">
                          Damaged reason: {item.damagedReason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {sub.driverNotes && (
                  <p className="text-xs text-ink-secondary">
                    <strong>Driver Note:</strong> {sub.driverNotes}
                  </p>
                )}

                {sub.reviewDecision?.reviewedAt && (
                  <div className="border-t border-line pt-2 text-xs text-ink-secondary">
                    <p>
                      Reviewed on {formatDateTime(sub.reviewDecision.reviewedAt)}
                      {sub.reviewDecision.reviewedBy?.fullName
                        ? ` by ${sub.reviewDecision.reviewedBy.fullName}`
                        : ""}
                    </p>
                    {sub.reviewDecision.reason && (
                      <p className="mt-0.5 text-ink-primary">
                        <strong>Decision Reason:</strong>{" "}
                        {sub.reviewDecision.reason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {reviewHistory.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Administrator Review Log</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {reviewHistory.map((entry, idx) => (
              <div
                key={`${entry.submissionNumber}-${entry.decision}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-line bg-surface-subtle px-3 py-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone={getReconciliationStatusTone(entry.decision)}>
                      {entry.decision}
                    </Badge>
                    <span className="font-medium text-ink-primary">
                      Submission #{entry.submissionNumber}
                    </span>
                  </div>
                  {entry.reason && (
                    <p className="text-ink-secondary">{entry.reason}</p>
                  )}
                </div>
                <div className="text-right text-ink-secondary">
                  <p>{formatDateTime(entry.reviewedAt)}</p>
                  {entry.reviewedBy?.fullName && (
                    <p>{entry.reviewedBy.fullName}</p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
