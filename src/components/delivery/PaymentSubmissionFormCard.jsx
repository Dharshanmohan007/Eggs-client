import { useState } from "react";
import { Upload, X } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  Textarea,
} from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  formatPaiseInputValue,
  formatPaiseToInr,
  parseRupeesInputToPaise,
} from "../../utils/currency.js";
import {
  generateActionIdempotencyKey,
  PAYMENT_METHOD_OPTIONS,
} from "../../utils/deliveryStatus.js";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function PaymentSubmissionFormCard({
  deliveryId,
  deliveryReference,
  availableHeadroomPaise,
  isAdminMode = false,
  onSuccess,
}) {
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [amountRupees, setAmountRupees] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [collectorNotes, setCollectorNotes] = useState("");
  const [adminDirectReason, setAdminDirectReason] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateActionIdempotencyKey("pay-sub")
  );

  const resetIdempotency = () =>
    setIdempotencyKey(generateActionIdempotencyKey("pay-sub"));

  const parsedPaise = parseRupeesInputToPaise(amountRupees);
  const amountValid =
    Number.isInteger(parsedPaise) &&
    parsedPaise >= 1 &&
    parsedPaise <= availableHeadroomPaise;

  const handleFileChange = (e) => {
    setFormError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setFormError("Payment evidence must be a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setFormError("Payment evidence file size cannot exceed 5 MB.");
      e.target.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    resetIdempotency();
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    resetIdempotency();
  };

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    setFormError("");

    if (!amountRupees.trim() || Number.isNaN(parsedPaise) || parsedPaise < 1) {
      setFormError(
        "Enter a valid positive INR amount with at most 2 decimal places (e.g. 250.00)."
      );
      return;
    }

    if (parsedPaise > availableHeadroomPaise) {
      setFormError(
        `Amount exceeds remaining available headroom (${formatPaiseToInr(
          availableHeadroomPaise
        )}). Reject pending payments first if you need to re-enter.`
      );
      return;
    }

    if (paymentMethod === "UPI" && transactionReference.trim().length < 3) {
      setFormError(
        "UPI transaction reference (at least 3 characters) is mandatory for UPI."
      );
      return;
    }

    if (isAdminMode && adminDirectReason.trim().length < 3) {
      setFormError(
        "Mandatory reason (at least 3 characters) is required when recording an exceptional admin counter payment."
      );
      return;
    }

    setConfirmOpen(true);
  };

  const handleSubmitFinal = async () => {
    if (submitting) return;
    setSubmitting(true);
    setUploadPct(0);
    setFormError("");

    try {
      let bodyToSend;
      if (selectedFile) {
        const formData = new FormData();
        formData.append("paymentMethod", paymentMethod);
        formData.append("amountPaise", String(parsedPaise));
        if (transactionReference.trim()) {
          formData.append("transactionReference", transactionReference.trim());
        }
        if (collectorNotes.trim()) {
          formData.append("collectorNotes", collectorNotes.trim());
        }
        if (isAdminMode && adminDirectReason.trim()) {
          formData.append("adminDirectReason", adminDirectReason.trim());
        }
        formData.append("evidence", selectedFile);
        bodyToSend = formData;
      } else {
        bodyToSend = {
          paymentMethod,
          amountPaise: parsedPaise,
          transactionReference: transactionReference.trim() || null,
          collectorNotes: collectorNotes.trim(),
          ...(isAdminMode
            ? { adminDirectReason: adminDirectReason.trim() }
            : {}),
        };
      }

      const result = await deliveryService.submitDeliveryPayment(
        deliveryId,
        bodyToSend,
        idempotencyKey,
        selectedFile
          ? (evt) => {
              if (evt.total) {
                setUploadPct(Math.round((evt.loaded / evt.total) * 100));
              }
            }
          : null
      );

      setConfirmOpen(false);
      setAmountRupees("");
      setTransactionReference("");
      setCollectorNotes("");
      setAdminDirectReason("");
      clearSelectedFile();
      setIdempotencyKey(generateActionIdempotencyKey("pay-sub"));
      onSuccess(result);
    } catch (err) {
      setConfirmOpen(false);
      setFormError(err?.message || "Unable to submit payment record.");
    } finally {
      setSubmitting(false);
      setUploadPct(0);
    }
  };

  if (availableHeadroomPaise <= 0) {
    return (
      <Alert variant="info">
        Full approved delivery amount is already accounted for by verified and/or pending payments. Wait for verification or reject a pending record before recording more payments.
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              {isAdminMode
                ? "Record Direct Shop / Counter Payment"
                : "Record Payment Collection"}
            </CardTitle>
            <CardDescription>
              Available uncollected headroom:{" "}
              <strong className="text-ink-primary">
                {formatPaiseToInr(availableHeadroomPaise)}
              </strong>{" "}
              (supports multiple partial UPI or CASH submissions).
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setAmountRupees(formatPaiseInputValue(availableHeadroomPaise));
              resetIdempotency();
              setFormError("");
            }}
          >
            Fill Max ({formatPaiseToInr(availableHeadroomPaise)})
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleOpenConfirm} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Payment Method"
              required
              options={PAYMENT_METHOD_OPTIONS}
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value);
                resetIdempotency();
                setFormError("");
              }}
            />

            <div>
              <Input
                label="Collected Amount (₹)"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 500.00"
                required
                className="min-h-11 text-base"
                value={amountRupees}
                onChange={(e) => {
                  setAmountRupees(e.target.value);
                  resetIdempotency();
                  setFormError("");
                }}
              />
              {amountRupees.trim() && (
                <p className="mt-1 text-xs text-ink-secondary">
                  {Number.isInteger(parsedPaise) && parsedPaise >= 1
                    ? `${parsedPaise.toLocaleString()} paise (${formatPaiseToInr(
                        parsedPaise
                      )})${
                        parsedPaise > availableHeadroomPaise
                          ? " — exceeds headroom!"
                          : ""
                      }`
                    : "Enter valid positive ₹ amount"}
                </p>
              )}
            </div>
          </div>

          <Input
            label={
              paymentMethod === "UPI"
                ? "UPI Transaction Reference (mandatory)"
                : "Cash Receipt Reference (optional)"
            }
            required={paymentMethod === "UPI"}
            placeholder={
              paymentMethod === "UPI"
                ? "e.g. UTR / UPI Ref ID"
                : "Optional receipt slip number"
            }
            className="min-h-11"
            maxLength={120}
            value={transactionReference}
            onChange={(e) => {
              setTransactionReference(e.target.value);
              resetIdempotency();
            }}
          />

          {isAdminMode && (
            <Textarea
              label="Mandatory Admin Direct Entry Reason"
              required
              placeholder="Explain why an administrator is recording this counter payment directly..."
              maxLength={500}
              value={adminDirectReason}
              onChange={(e) => {
                setAdminDirectReason(e.target.value);
                resetIdempotency();
              }}
            />
          )}

          <Textarea
            label="Notes (optional)"
            placeholder="Shopkeeper payment remark or collection note..."
            maxLength={500}
            value={collectorNotes}
            onChange={(e) => {
              setCollectorNotes(e.target.value);
              resetIdempotency();
            }}
          />

          {/* Camera / Image Evidence Upload */}
          <div className="space-y-2 rounded-md border border-line bg-surface-subtle p-3">
            <label className="block text-xs font-medium text-ink-primary">
              Supporting Payment Proof Image (optional · JPG, PNG, WebP · max 5 MB)
            </label>
            <p className="text-xs text-ink-secondary">
              Screenshot or receipt photo is stored securely for admin inspection and is not treated as automatic proof of funds received.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink-primary hover:bg-surface-muted">
                <Upload className="h-4 w-4" />
                <span>{selectedFile ? "Change Photo" : "Capture / Choose Photo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              {selectedFile && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={clearSelectedFile}
                >
                  <X className="h-4 w-4" />
                  <span>Remove</span>
                </Button>
              )}
            </div>
            {previewUrl && (
              <div className="pt-2">
                <img
                  src={previewUrl}
                  alt="Selected payment proof preview"
                  className="max-h-48 rounded border border-line object-contain"
                />
                <p className="mt-1 text-xs text-ink-secondary">
                  {selectedFile?.name} (
                  {Math.ceil((selectedFile?.size || 0) / 1024)} KB)
                </p>
              </div>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            fullWidth
            className="min-h-12 text-base"
            disabled={!amountValid}
          >
            Review & Submit Payment
          </Button>
        </form>

        <Modal
          open={confirmOpen}
          onClose={() => !submitting && setConfirmOpen(false)}
          title={`Confirm Payment Submission — ${deliveryReference}`}
          description={`Recording ${paymentMethod} payment of ${formatPaiseToInr(
            parsedPaise
          )}. Payments stay in PENDING_VERIFICATION until explicitly verified by an administrator.`}
          footer={
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="lg"
                className="min-h-11"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
              >
                Edit
              </Button>
              <Button
                size="lg"
                className="min-h-11"
                loading={submitting}
                onClick={handleSubmitFinal}
              >
                {submitting && uploadPct > 0
                  ? `Uploading (${uploadPct}%)...`
                  : "Confirm Submit"}
              </Button>
            </div>
          }
        >
          <div className="space-y-1.5 text-xs text-ink-secondary">
            <p>
              Method: <strong className="text-ink-primary">{paymentMethod}</strong>
            </p>
            <p>
              Amount:{" "}
              <strong className="text-ink-primary">
                {formatPaiseToInr(parsedPaise)}
              </strong>
            </p>
            {transactionReference.trim() && (
              <p>
                Reference:{" "}
                <strong className="text-ink-primary">
                  {transactionReference.trim()}
                </strong>
              </p>
            )}
            <p>
              Evidence attached:{" "}
              <strong className="text-ink-primary">
                {selectedFile ? selectedFile.name : "None"}
              </strong>
            </p>
          </div>
        </Modal>
      </CardContent>
    </Card>
  );
}
