import { useState } from "react";
import { Alert, Button, Modal, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { generateActionIdempotencyKey } from "../../utils/deliveryStatus.js";

function DispatchConfirmModalContent({ delivery, onClose, onSuccess }) {
  const [dispatchNotes, setDispatchNotes] = useState("");
  const [idempotencyKey] = useState(() =>
    generateActionIdempotencyKey("disp")
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleConfirmDispatch = async () => {
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const updated = await deliveryService.dispatchDelivery(
        delivery.id,
        dispatchNotes.trim(),
        idempotencyKey
      );
      onSuccess(updated);
    } catch (err) {
      setError(err?.message || "Failed to confirm warehouse dispatch.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={`Confirm Warehouse Dispatch — ${delivery.deliveryReference}`}
      description={`Dispatching deducts ${Number(
        delivery.totalRequestedBaseEggs || 0
      ).toLocaleString()} eggs from reserved and total warehouse stock via STOCK_DISPATCHED movement.`}
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={submitting} onClick={handleConfirmDispatch}>
            Confirm Dispatch
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-1 text-xs">
          <p className="font-semibold text-ink-primary">
            Shop: {delivery.shopSnapshot?.shopName}
          </p>
          <p className="text-ink-secondary">
            Driver:{" "}
            {delivery.assignedDeliveryPersonnel?.fullName || "Unassigned"}
          </p>
          <p className="text-ink-secondary">
            Quantity to dispatch:{" "}
            <strong className="text-ink-primary">
              {Number(delivery.totalRequestedBaseEggs || 0).toLocaleString()}{" "}
              eggs
            </strong>
          </p>
        </div>

        <Textarea
          label="Dispatch Notes (optional)"
          placeholder="Vehicle number, gate/loading bay reference, seal note..."
          maxLength={1000}
          value={dispatchNotes}
          onChange={(e) => setDispatchNotes(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function DispatchConfirmModal({
  delivery,
  open,
  onClose,
  onSuccess,
}) {
  if (!open || !delivery) return null;

  return (
    <DispatchConfirmModalContent
      key={delivery.id}
      delivery={delivery}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
