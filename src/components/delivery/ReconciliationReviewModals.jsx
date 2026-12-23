import { useState } from "react";
import { Alert, Button, Modal, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { generateActionIdempotencyKey } from "../../utils/deliveryStatus.js";

const REVIEW_COPY = {
  approve: {
    title: (ref) => `Approve Reconciliation — ${ref}`,
    description:
      "Approving confirms delivered, pending warehouse return, and pending damage quantities, and transitions the delivery to RECONCILED. Warehouse sellable stock balances remain unchanged until Phase 8 confirmation.",
    confirmLabel: "Confirm Approval",
    variant: "primary",
    requireReason: false,
    reasonLabel: "Approval Notes (optional)",
    placeholder: "Optional verification note...",
  },
  return: {
    title: (ref) => `Return for Correction — ${ref}`,
    description:
      "Returning sends this reconciliation back to the delivery personnel so they can submit corrected quantities.",
    confirmLabel: "Return for Correction",
    variant: "outline",
    requireReason: true,
    reasonLabel: "Mandatory Correction Reason",
    placeholder: "Specify exact quantity discrepancy or missing note...",
  },
  reject: {
    title: (ref) => `Reject Reconciliation — ${ref}`,
    description:
      "Rejecting marks this reconciliation claim as REJECTED and prevents further resubmission on this record.",
    confirmLabel: "Confirm Rejection",
    variant: "danger",
    requireReason: true,
    reasonLabel: "Mandatory Rejection Reason",
    placeholder: "Provide reason for rejecting reconciliation...",
  },
};

function ReconciliationReviewModalInner({
  deliveryId,
  deliveryReference,
  reconciliation,
  mode,
  onClose,
  onSuccess,
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    generateActionIdempotencyKey(`rec-rev-${mode}`)
  );

  const copy = REVIEW_COPY[mode] || REVIEW_COPY.approve;

  const handleConfirm = async () => {
    if (submitting) return;
    setError("");
    const cleaned = text.trim();

    if (copy.requireReason && cleaned.length < 3) {
      setError("Please provide a clear reason (at least 3 characters).");
      return;
    }

    setSubmitting(true);
    try {
      let result = null;
      if (mode === "approve") {
        result = await deliveryService.approveReconciliation(
          deliveryId,
          cleaned,
          idempotencyKey
        );
      } else if (mode === "return") {
        result = await deliveryService.returnReconciliationForCorrection(
          deliveryId,
          cleaned,
          idempotencyKey
        );
      } else if (mode === "reject") {
        result = await deliveryService.rejectReconciliation(
          deliveryId,
          cleaned,
          idempotencyKey
        );
      }
      onSuccess(result, mode);
    } catch (err) {
      setError(err?.message || "Unable to complete reconciliation review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={copy.title(deliveryReference)}
      description={copy.description}
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={copy.variant}
            loading={submitting}
            onClick={handleConfirm}
          >
            {copy.confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        {reconciliation?.totals && (
          <div className="rounded-md border border-line bg-surface-subtle p-3 text-xs space-y-1">
            <p className="font-semibold text-ink-primary">
              Submission #{reconciliation.submissionCount} Summary (INDIVIDUAL_EGGS)
            </p>
            <p className="text-ink-secondary">
              Dispatched:{" "}
              <strong>{reconciliation.totals.dispatchedEggs}</strong> · Delivered:{" "}
              <strong>{reconciliation.totals.deliveredEggs}</strong> · Undelivered
              (Pending Return):{" "}
              <strong>{reconciliation.totals.undeliveredEggs}</strong> · Damaged
              (Pending Write-Off):{" "}
              <strong>{reconciliation.totals.damagedEggs}</strong>
            </p>
          </div>
        )}

        <Textarea
          label={copy.reasonLabel}
          required={copy.requireReason}
          placeholder={copy.placeholder}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function ReconciliationReviewModals({
  deliveryId,
  deliveryReference,
  reconciliation,
  mode,
  onClose,
  onSuccess,
}) {
  if (!deliveryId || !mode) return null;

  return (
    <ReconciliationReviewModalInner
      key={`${deliveryId}-${mode}-${reconciliation?.submissionCount || 0}`}
      deliveryId={deliveryId}
      deliveryReference={deliveryReference}
      reconciliation={reconciliation}
      mode={mode}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
