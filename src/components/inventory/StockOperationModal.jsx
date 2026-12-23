import { useState } from "react";
import { Alert, Button, Input, Modal, Select, Textarea } from "../ui/index.js";
import { inventoryService } from "../../services/inventoryService.js";
import {
  ADJUSTMENT_REASON_CATEGORIES,
  INVENTORY_UNIT_OPTIONS,
  STOCK_IN_REASON_CATEGORIES,
  formatInt,
  generateIdempotencyKey,
  getPreviewFactor,
} from "../../utils/inventoryDisplay.js";

function StockOperationForm({ mode, item, onClose, onSuccess }) {
  const [form, setForm] = useState({
    direction: mode === "stock-in" ? "INCREASE" : "DECREASE",
    quantity: "",
    unit: "TRAYS",
    reasonCategory:
      mode === "stock-in" ? "SUPPLIER_RECEIPT" : "COUNT_CORRECTION",
    reason: "",
  });
  const [idempotencyKey] = useState(generateIdempotencyKey);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const factor = getPreviewFactor(item.packagingConfig, form.unit);
  const previewEggs = factor * Number(form.quantity || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Quantity must be a positive whole number.");
      return;
    }
    if (form.reason.trim().length < 3) {
      setError("Reason must be at least 3 characters.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      if (mode === "stock-in") {
        await inventoryService.stockIn(item.id, {
          quantity: qty,
          unit: form.unit,
          reasonCategory: form.reasonCategory,
          reason: form.reason.trim(),
          idempotencyKey,
        });
        onSuccess?.(`Added ${qty} ${form.unit} to ${item.itemName}.`);
      } else {
        await inventoryService.adjustStock(item.id, {
          direction: form.direction,
          quantity: qty,
          unit: form.unit,
          reasonCategory: form.reasonCategory,
          reason: form.reason.trim(),
          idempotencyKey,
        });
        onSuccess?.(`Adjusted stock for ${item.itemName}.`);
      }
      onClose?.();
    } catch (err) {
      setError(err?.message || "Stock operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose?.()}
      title={
        mode === "stock-in"
          ? `Add Stock — ${item.itemName}`
          : `Adjust Stock — ${item.itemName}`
      }
      description={`Current available stock: ${formatInt(
        item.availableBaseEggs
      )} individual eggs`}
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={submitting} onClick={handleSubmit}>
            Confirm Operation
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {mode === "adjust" && (
          <Select
            label="Adjustment direction"
            options={[
              { value: "DECREASE", label: "Decrease (deduct stock)" },
              { value: "INCREASE", label: "Increase (add stock)" },
            ]}
            value={form.direction}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, direction: e.target.value }))
            }
          />
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Quantity"
            type="number"
            min="1"
            step="1"
            value={form.quantity}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, quantity: e.target.value }))
            }
            required
          />
          <Select
            label="Unit"
            options={INVENTORY_UNIT_OPTIONS}
            value={form.unit}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, unit: e.target.value }))
            }
          />
        </div>

        {factor > 0 && Number(form.quantity) > 0 && (
          <Alert variant="info">
            Conversion:{" "}
            <strong className="tabular-nums">
              {form.quantity} {form.unit} × {formatInt(factor)} ={" "}
              {formatInt(previewEggs)} individual eggs
            </strong>
          </Alert>
        )}

        <Select
          label="Reason category"
          options={
            mode === "stock-in"
              ? STOCK_IN_REASON_CATEGORIES
              : ADJUSTMENT_REASON_CATEGORIES
          }
          value={form.reasonCategory}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, reasonCategory: e.target.value }))
          }
        />

        <Textarea
          label="Reason details"
          required
          placeholder="Describe supplier batch, breakage cause, or audit count reason..."
          value={form.reason}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, reason: e.target.value }))
          }
        />
      </form>
    </Modal>
  );
}

export function StockOperationModal({ open, mode, item, onClose, onSuccess }) {
  if (!open || !item) return null;

  return (
    <StockOperationForm
      key={`${mode}-${item.id}`}
      mode={mode}
      item={item}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
