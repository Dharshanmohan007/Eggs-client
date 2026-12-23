import { useState } from "react";
import { Alert, Button, Modal, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import { generateActionIdempotencyKey } from "../../utils/deliveryStatus.js";

function PaymentVerifyModalInner({ payment, mode, onClose, onSuccess }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    generateActionIdempotencyKey(`pay-${mode}`)
  );

  const isReject = mode === "reject";

  const handleConfirm = async () => {
    if (submitting) return;
    setError("");
    const cleaned = text.trim();
    if (isReject && cleaned.length < 3) {
      setError("Rejection reason must be at least 3 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result = isReject
        ? await deliveryService.rejectPayment(payment.id, cleaned, idempotencyKey)
        : await deliveryService.verifyPayment(
            payment.id,
            cleaned,
            idempotencyKey
          );
      onSuccess(result, mode);
    } catch (err) {
      setError(err?.message || "Failed to process payment decision.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={
        isReject
          ? `Reject Payment — ${payment.deliveryReference}`
          : `Verify Payment — ${payment.deliveryReference}`
      }
      description={
        isReject
          ? "Rejecting marks this payment REJECTED and immediately releases its reserved headroom so corrected payments can be submitted."
          : "Only verify after confirming actual bank/UPI credit or cash receipt. Verifying updates the verified balance without auto-closing the delivery."
      }
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={isReject ? "danger" : "primary"}
            loading={submitting}
            onClick={handleConfirm}
          >
            {isReject ? "Confirm Reject" : "Confirm Verify"}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-1 text-xs">
          <p className="font-semibold text-ink-primary">
            {payment.paymentMethod} · {formatPaiseToInr(payment.amountPaise)}
          </p>
          {payment.transactionReference && (
            <p className="text-ink-secondary">
              Ref: {payment.transactionReference}
            </p>
          )}
          <p className="text-ink-secondary">
            Submitted by: {payment.submittedBy?.fullName || "—"} (
            {payment.submittedByRole})
          </p>
        </div>

        <Textarea
          label={
            isReject
              ? "Mandatory Rejection Reason"
              : "Verification Notes (optional)"
          }
          required={isReject}
          placeholder={
            isReject
              ? "e.g. UTR not found in bank statement, cash mismatch..."
              : "Bank ref verified / cash receipt confirmed..."
          }
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function PaymentVerifyModals({ payment, mode, onClose, onSuccess }) {
  if (!payment || !mode) return null;

  return (
    <PaymentVerifyModalInner
      key={`${payment.id}-${mode}`}
      payment={payment}
      mode={mode}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
