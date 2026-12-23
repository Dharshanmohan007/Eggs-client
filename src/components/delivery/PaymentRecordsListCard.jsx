import { CheckCircle2, Eye, XCircle } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/index.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatDateTime,
  getPaymentVerificationTone,
} from "../../utils/deliveryStatus.js";

export function PaymentRecordsListCard({
  payments = [],
  onInspectEvidence,
  canVerify = false,
  onOpenVerify,
  onOpenReject,
  emptyText = "No payment submissions recorded for this delivery yet.",
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Submissions &amp; Verification History</CardTitle>
        <CardDescription>
          Immutable payment audit trail. Pending and rejected submissions never count toward verified paid totals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {payments.length === 0 ? (
          <p className="py-4 text-center text-sm text-ink-secondary">
            {emptyText}
          </p>
        ) : (
          payments.map((payment) => {
            const isPending =
              payment.verificationStatus === "PENDING_VERIFICATION";

            return (
              <div
                key={payment.id}
                className="rounded-md border border-line bg-surface-subtle p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold tabular-nums text-ink-primary">
                        {formatPaiseToInr(payment.amountPaise)}
                      </span>
                      <Badge tone="neutral">{payment.paymentMethod}</Badge>
                      <Badge
                        tone={getPaymentVerificationTone(
                          payment.verificationStatus
                        )}
                      >
                        {payment.verificationStatus}
                      </Badge>
                      {payment.isAdminDirectPayment && (
                        <Badge tone="info">Admin Direct</Badge>
                      )}
                    </div>

                    {payment.transactionReference && (
                      <p className="text-xs text-ink-primary">
                        Ref:{" "}
                        <span className="font-mono font-medium">
                          {payment.transactionReference}
                        </span>
                      </p>
                    )}

                    <p className="text-xs text-ink-secondary">
                      Submitted by{" "}
                      <span className="font-medium text-ink-primary">
                        {payment.submittedBy?.fullName || "—"}
                      </span>{" "}
                      ({payment.submittedByRole}) ·{" "}
                      {formatDateTime(payment.submittedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {payment.evidence?.viewPath && onInspectEvidence && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-9"
                        onClick={() => onInspectEvidence(payment)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect Proof</span>
                      </Button>
                    )}

                    {canVerify && isPending && (
                      <>
                        <Button
                          size="sm"
                          variant="primary"
                          className="min-h-9"
                          onClick={() => onOpenVerify?.(payment)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Verify</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          className="min-h-9"
                          onClick={() => onOpenReject?.(payment)}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {payment.adminDirectReason && (
                  <p className="text-xs text-ink-secondary">
                    Direct payment reason: {payment.adminDirectReason}
                  </p>
                )}

                {payment.collectorNotes && (
                  <p className="text-xs text-ink-secondary">
                    Notes: {payment.collectorNotes}
                  </p>
                )}

                {payment.verificationStatus === "VERIFIED" && (
                  <p className="text-xs text-ink-secondary">
                    Verified by{" "}
                    <span className="font-medium text-ink-primary">
                      {payment.verifiedBy?.fullName || "—"}
                    </span>{" "}
                    on {formatDateTime(payment.verifiedAt)}
                  </p>
                )}

                {payment.verificationStatus === "REJECTED" && (
                  <Alert variant="error" title="Rejected by Administrator">
                    {payment.rejectionReason || "No reason recorded."}
                  </Alert>
                )}

                {payment.verificationHistory?.length > 0 && (
                  <div className="border-t border-line pt-2 text-[11px] text-ink-secondary space-y-1">
                    {payment.verificationHistory.map((h, idx) => (
                      <div key={`${payment.id}-hist-${idx}`}>
                        <span className="font-medium text-ink-primary">
                          {h.status}
                        </span>{" "}
                        by {h.decidedBy?.fullName || "System"} ·{" "}
                        {formatDateTime(h.decidedAt)}
                        {h.reason ? ` — ${h.reason}` : ""}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
