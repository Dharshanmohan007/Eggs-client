import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Alert, Button, Modal, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import { generateActionIdempotencyKey } from "../../utils/deliveryStatus.js";

function ChecklistRow({ ok, label }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0 text-status-error" />
      )}
      <span className={ok ? "text-ink-primary" : "text-status-error font-medium"}>
        {label}
      </span>
    </div>
  );
}

function DeliveryClosureModalInner({
  delivery,
  closureEligibility,
  onClose,
  onSuccess,
}) {
  const [reason, setReason] = useState("");
  const [closureNotes, setClosureNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    generateActionIdempotencyKey("del-close")
  );

  const isCreditMode = Boolean(closureEligibility?.canCreditClose);
  const isLegacyMode = Boolean(closureEligibility?.canLegacyClose);
  const isStandardMode = Boolean(closureEligibility?.canStandardClose);
  const canProceed = isStandardMode || isCreditMode || isLegacyMode;
  const requiresReason = isCreditMode || isLegacyMode;

  const handleConfirm = async () => {
    if (submitting || !canProceed) return;
    setError("");
    const trimmedReason = reason.trim();
    if (requiresReason && trimmedReason.length < 5) {
      setError(
        isCreditMode
          ? "Credit closure authorization reason must be at least 5 characters."
          : "Legacy unpriced closure authorization reason must be at least 5 characters."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        authorizeCreditClosure: isCreditMode,
        creditClosureReason: isCreditMode ? trimmedReason : "",
        authorizeLegacyUnpricedClosure: isLegacyMode,
        legacyClosureReason: isLegacyMode ? trimmedReason : "",
        closureNotes: closureNotes.trim(),
      };
      const result = await deliveryService.closeDelivery(
        delivery.id,
        payload,
        idempotencyKey
      );
      onSuccess(result);
    } catch (err) {
      setError(err?.message || "Failed to close delivery.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={
        isCreditMode
          ? `Authorize Credit Closure — ${delivery.deliveryReference}`
          : isLegacyMode
          ? `Authorize Legacy Closure — ${delivery.deliveryReference}`
          : `Complete & Close Delivery — ${delivery.deliveryReference}`
      }
      description="Finalizes the delivery lifecycle as COMPLETED, records any remaining reconciled damage write-offs, and restores driver availability if no other active orders remain."
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={requiresReason ? "primary" : "success"}
            loading={submitting}
            disabled={!canProceed}
            onClick={handleConfirm}
          >
            {isCreditMode
              ? "Authorize Credit Closure"
              : isLegacyMode
              ? "Authorize Legacy Closure"
              : "Confirm Close Delivery"}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-2">
          <ChecklistRow
            ok={Boolean(closureEligibility?.reconciliationApproved)}
            label="Quantity reconciliation APPROVED"
          />
          <ChecklistRow
            ok={Boolean(closureEligibility?.returnCleared)}
            label="Warehouse return cleared (CONFIRMED or NOT_REQUIRED)"
          />
          <ChecklistRow
            ok={!closureEligibility?.hasPendingPayments}
            label="Zero payments awaiting verification (pendingVerificationPaise === 0)"
          />
          <ChecklistRow
            ok={canProceed}
            label={
              isStandardMode
                ? "Approved payment verified 100% (₹0.00 outstanding)"
                : isCreditMode
                ? `Credit closure exception (${formatPaiseToInr(
                    closureEligibility.outstandingPaise
                  )} outstanding — remains collectible after closure)`
                : isLegacyMode
                ? "Explicit legacy unpriced delivery exception required"
                : "Resolve blocked prerequisites above before closing"
            }
          />
        </div>

        {isCreditMode && (
          <Alert variant="warning" title="Authorized Credit Balance Snapshot">
            Closing records an immutable snapshot of{" "}
            <strong>
              {formatPaiseToInr(closureEligibility.outstandingPaise)}
            </strong>{" "}
            outstanding credit. Payment status stays{" "}
            <strong>{delivery.paymentStatus}</strong> (never marked PAID) and post-closure settlements remain enabled.
          </Alert>
        )}

        {isLegacyMode && (
          <Alert variant="warning" title="Legacy Unpriced Delivery Exception">
            No catalog/override pricing was configured at creation. Closing preserves payment status as <strong>NOT_APPLICABLE</strong> with a mandatory audit explanation.
          </Alert>
        )}

        {requiresReason && (
          <Textarea
            label={
              isCreditMode
                ? "Mandatory Credit Closure Reason (min 5 chars)"
                : "Mandatory Legacy Closure Reason (min 5 chars)"
            }
            required
            placeholder={
              isCreditMode
                ? "e.g. Approved 7-day shop credit arrangement by warehouse manager..."
                : "e.g. Pre-Phase-7 unpriced delivery settled offline..."
            }
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}

        <Textarea
          label="Closure Remarks (optional)"
          placeholder="Final closure notes..."
          value={closureNotes}
          onChange={(e) => setClosureNotes(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function DeliveryClosureModal({
  open,
  delivery,
  closureEligibility,
  onClose,
  onSuccess,
}) {
  if (!open || !delivery) return null;

  return (
    <DeliveryClosureModalInner
      key={`${delivery.id}-${delivery.paymentStatus}-${closureEligibility?.outstandingPaise}`}
      delivery={delivery}
      closureEligibility={closureEligibility}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
