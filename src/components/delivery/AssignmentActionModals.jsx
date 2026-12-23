import { useState } from "react";
import { Alert, Button, Modal, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  formatUnitQuantity,
  generateActionIdempotencyKey,
} from "../../utils/deliveryStatus.js";

const MODAL_COPY = {
  accept: {
    getTitle: (d) => `Accept ${d.deliveryReference}?`,
    getDescription: (d) =>
      `Confirm you are available and ready to take this delivery for ${d.shopSnapshot?.shopName}.`,
    confirmLabel: "Confirm Accept",
    variant: "primary",
  },
  reject: {
    getTitle: (d) => `Reject ${d.deliveryReference}?`,
    getDescription: () =>
      "Rejecting immediately releases the reserved stock and returns your status to AVAILABLE.",
    confirmLabel: "Confirm Reject",
    variant: "danger",
  },
  start: {
    getTitle: (d) => `Start Journey for ${d.deliveryReference}?`,
    getDescription: (d) =>
      `Confirm departure from the warehouse towards ${d.shopSnapshot?.shopName}. This moves the delivery to IN_TRANSIT.`,
    confirmLabel: "Start Journey",
    variant: "primary",
  },
  "reached-shop": {
    getTitle: (d) => `Confirm Arrival at ${d.shopSnapshot?.shopName}?`,
    getDescription: (d) =>
      `Mark delivery ${d.deliveryReference} as REACHED_SHOP. Only confirm once you have physically arrived at the destination shop.`,
    confirmLabel: "Confirm Reached Shop",
    variant: "primary",
  },
};

function AssignmentActionModalContent({ delivery, mode, onClose, onSuccess }) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [actionKey] = useState(() =>
    generateActionIdempotencyKey(`drv-${mode}`)
  );

  const copy = MODAL_COPY[mode] || MODAL_COPY.accept;
  const isReject = mode === "reject";

  const handleConfirm = async () => {
    if (submitting) return;
    setError("");

    if (isReject) {
      const trimmed = reason.trim();
      if (trimmed.length < 3) {
        setError("Please provide a rejection reason (at least 3 characters).");
        return;
      }
    }

    setSubmitting(true);
    try {
      let updated = null;
      if (mode === "accept") {
        updated = await deliveryService.acceptAssignment(delivery.id);
        onSuccess(updated, "accepted");
      } else if (mode === "reject") {
        updated = await deliveryService.rejectAssignment(
          delivery.id,
          reason.trim()
        );
        onSuccess(updated, "rejected");
      } else if (mode === "start") {
        updated = await deliveryService.startJourney(delivery.id, actionKey);
        onSuccess(updated, "started");
      } else if (mode === "reached-shop") {
        updated = await deliveryService.reachedShop(delivery.id, actionKey);
        onSuccess(updated, "reached-shop");
      }
    } catch (err) {
      setError(err?.message || "Unable to complete action.");
      if (err?.code === "ASSIGNMENT_EXPIRED") {
        onSuccess(null, "expired", err?.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={copy.getTitle(delivery)}
      description={copy.getDescription(delivery)}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            size="lg"
            className="min-h-11"
            disabled={submitting}
            onClick={onClose}
          >
            Go Back
          </Button>
          <Button
            variant={copy.variant}
            size="lg"
            className="min-h-11"
            loading={submitting}
            onClick={handleConfirm}
          >
            {copy.confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-1">
          <p className="font-semibold text-ink-primary">
            {delivery.shopSnapshot?.shopName}
          </p>
          <p className="text-xs text-ink-secondary">
            {(delivery.items || [])
              .map(
                (i) =>
                  `${i.itemNameSnapshot}: ${formatUnitQuantity(
                    i.requestedQuantity,
                    i.requestedUnit
                  )}`
              )
              .join(" · ")}
          </p>
        </div>

        {isReject && (
          <Textarea
            label="Rejection Reason (required)"
            required
            placeholder="e.g. Vehicle issue, route unreachable, personal emergency..."
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </div>
    </Modal>
  );
}

export function AssignmentActionModals({
  delivery,
  mode,
  onClose,
  onSuccess,
}) {
  if (!delivery || !mode) return null;

  return (
    <AssignmentActionModalContent
      key={`${delivery.id}-${mode}`}
      delivery={delivery}
      mode={mode}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
