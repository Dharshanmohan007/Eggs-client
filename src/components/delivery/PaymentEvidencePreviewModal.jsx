import { useState } from "react";
import { Alert, Badge, Button, Modal, Spinner } from "../ui/index.js";
import { API_BASE_URL } from "../../lib/apiClient.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatDateTime,
  getPaymentVerificationTone,
} from "../../utils/deliveryStatus.js";

function EvidenceImageContent({ payment }) {
  const [imgState, setImgState] = useState("loading");
  const evidenceUrl = `${API_BASE_URL}${payment.evidence.viewPath}`;

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-subtle p-3 text-xs">
        <div>
          <p className="font-semibold text-ink-primary">
            {payment.paymentMethod} · {formatPaiseToInr(payment.amountPaise)}
          </p>
          {payment.transactionReference && (
            <p className="text-ink-secondary">
              Ref: {payment.transactionReference}
            </p>
          )}
          <p className="text-ink-secondary">
            Uploaded {formatDateTime(payment.evidence.uploadedAt)} ·{" "}
            {payment.evidence.format?.toUpperCase()} (
            {Math.ceil((payment.evidence.bytes || 0) / 1024)} KB)
          </p>
        </div>
        <Badge tone={getPaymentVerificationTone(payment.verificationStatus)}>
          {payment.verificationStatus}
        </Badge>
      </div>

      <Alert variant="warning">
        Payment screenshot evidence is supporting information only — confirm actual receipt in your bank/UPI statement or cash ledger before verifying.
      </Alert>

      <div className="relative flex min-h-48 items-center justify-center overflow-hidden rounded-md border border-line bg-surface-subtle p-2">
        {imgState === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner label="Loading secure payment evidence" />
          </div>
        )}
        {imgState === "error" ? (
          <Alert variant="error">
            Unable to load evidence image. Please verify storage availability or retry.
          </Alert>
        ) : (
          <img
            src={evidenceUrl}
            crossOrigin="use-credentials"
            alt={`Payment proof for ${payment.deliveryReference}`}
            className="max-h-[60vh] w-auto rounded object-contain"
            onLoad={() => setImgState("loaded")}
            onError={() => setImgState("error")}
          />
        )}
      </div>
    </div>
  );
}

export function PaymentEvidencePreviewModal({ payment, open, onClose }) {
  if (!open || !payment?.evidence?.viewPath) return null;

  return (
    <Modal
      open
      onClose={onClose}
      title={`Payment Evidence — ${payment.deliveryReference}`}
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <EvidenceImageContent key={payment.id} payment={payment} />
    </Modal>
  );
}
