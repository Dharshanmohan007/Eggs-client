import { useMemo, useState } from "react";
import { Alert, Button, Input, Modal, Select, Textarea } from "../ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { generateActionIdempotencyKey } from "../../utils/deliveryStatus.js";

const SURPLUS_CLASSIFICATION_OPTIONS = [
  { value: "", label: "Select surplus classification..." },
  {
    value: "DRIVER_UNDERCOUNT",
    label: "Driver Undercount at Return Declaration",
  },
  {
    value: "LATE_TRUCK_RECOVERY",
    label: "Recovered Additional Tray / Eggs on Vehicle",
  },
  {
    value: "COUNT_CORRECTION_AT_DOCK",
    label: "Warehouse Dock Physical Recount Correction",
  },
];

const buildInitialInspectionLines = (warehouseReturn) =>
  (warehouseReturn?.items || []).map((item) => ({
    inventoryItemId: item.inventoryItem,
    itemNameSnapshot: item.itemNameSnapshot,
    approvedUndeliveredEggs: item.approvedUndeliveredEggs,
    driverReturnedEggs: item.driverReturnedEggs,
    driverShortageEggs: item.driverShortageEggs,
    warehouseReceivedEggs: String(item.driverReturnedEggs),
    acceptedSoundEggs: String(item.driverReturnedEggs),
    rejectedDamagedEggs: "0",
    discrepancyReason:
      item.driverDiscrepancyReason || "",
    damageInspectionReason: "",
    authorizeSurplus: false,
    surplusClassification: "",
    surplusReason: "",
  }));

const parseNonNegWhole = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return NaN;
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
};

function InspectWarehouseModalInner({
  deliveryId,
  deliveryReference,
  warehouseReturn,
  onClose,
  onSuccess,
}) {
  const [lines, setLines] = useState(() =>
    buildInitialInspectionLines(warehouseReturn)
  );
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateActionIdempotencyKey("ret-insp")
  );

  const resetIdempotency = () =>
    setIdempotencyKey(generateActionIdempotencyKey("ret-insp"));

  const evaluated = useMemo(() => {
    const mapped = lines.map((line) => {
      const recVal = parseNonNegWhole(line.warehouseReceivedEggs);
      const soundVal = parseNonNegWhole(line.acceptedSoundEggs);
      const dmgVal = parseNonNegWhole(line.rejectedDamagedEggs);
      const validInts =
        Number.isInteger(recVal) &&
        Number.isInteger(soundVal) &&
        Number.isInteger(dmgVal);

      const exceedsUndelivered =
        validInts && recVal > line.approvedUndeliveredEggs;
      const partitionOk = validInts && soundVal + dmgVal === recVal;
      const dockShortage = validInts
        ? Math.max(0, line.driverReturnedEggs - recVal)
        : 0;
      const surplusEggs = validInts
        ? Math.max(0, recVal - line.driverReturnedEggs)
        : 0;
      const hasSurplus = validInts && !exceedsUndelivered && surplusEggs > 0;
      const finalMissing = validInts
        ? line.approvedUndeliveredEggs - recVal
        : NaN;
      const needsDiscrepancyReason =
        validInts &&
        (dockShortage > 0 || finalMissing > 0) &&
        line.discrepancyReason.trim().length < 3;
      const needsDamageReason =
        validInts && dmgVal > 0 && line.damageInspectionReason.trim().length < 3;
      const needsSurplusAuth = hasSurplus && !line.authorizeSurplus;
      const needsSurplusClassification =
        hasSurplus && !line.surplusClassification;
      const needsSurplusReason =
        hasSurplus && line.surplusReason.trim().length < 5;

      return {
        ...line,
        recVal,
        soundVal,
        dmgVal,
        dockShortage,
        surplusEggs,
        hasSurplus,
        finalMissing,
        valid:
          validInts &&
          !exceedsUndelivered &&
          partitionOk &&
          !needsDiscrepancyReason &&
          !needsDamageReason &&
          !needsSurplusAuth &&
          !needsSurplusClassification &&
          !needsSurplusReason,
        exceedsUndelivered,
        partitionOk,
        needsDiscrepancyReason,
        needsDamageReason,
        needsSurplusAuth,
        needsSurplusClassification,
        needsSurplusReason,
      };
    });

    const totals = mapped.reduce(
      (acc, l) => ({
        sound: acc.sound + (Number.isInteger(l.soundVal) ? l.soundVal : 0),
        damaged: acc.damaged + (Number.isInteger(l.dmgVal) ? l.dmgVal : 0),
        missing:
          acc.missing +
          (Number.isInteger(l.finalMissing) && l.finalMissing >= 0
            ? l.finalMissing
            : 0),
        surplus: acc.surplus + (l.hasSurplus ? l.surplusEggs : 0),
        dockShortage: acc.dockShortage + (l.dockShortage || 0),
      }),
      { sound: 0, damaged: 0, missing: 0, surplus: 0, dockShortage: 0 }
    );

    return {
      lines: mapped,
      allValid: mapped.every((l) => l.valid),
      totals,
    };
  }, [lines]);

  const updateLine = (index, field, val) => {
    setError("");
    resetIdempotency();
    setLines((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleConfirm = async () => {
    if (submitting) return;
    if (!evaluated.allValid) {
      setError(
        "Resolve all quantity partition checks and mandatory discrepancy/damage reasons before confirming inspection."
      );
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const payload = {
        items: evaluated.lines.map((l) => ({
          inventoryItemId: l.inventoryItemId,
          warehouseReceivedEggs: l.recVal,
          acceptedSoundEggs: l.soundVal,
          rejectedDamagedEggs: l.dmgVal,
          discrepancyReason: l.discrepancyReason.trim(),
          damageInspectionReason: l.damageInspectionReason.trim(),
          ...(l.hasSurplus
            ? {
                authorizeSurplus: Boolean(l.authorizeSurplus),
                surplusClassification: l.surplusClassification,
                surplusReason: l.surplusReason.trim(),
              }
            : {
                authorizeSurplus: false,
                surplusClassification: null,
                surplusReason: "",
              }),
        })),
        inspectionNotes: inspectionNotes.trim(),
      };
      const result = await deliveryService.inspectWarehouseReturn(
        deliveryId,
        payload,
        idempotencyKey
      );
      onSuccess(result, "inspect");
    } catch (err) {
      setError(err?.message || "Failed to confirm warehouse inspection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={`Confirm Physical Warehouse Receipt — ${deliveryReference}`}
      description="Count physically returned eggs. Confirmed sound eggs restore sellable stock (RETURN_IN); damaged and missing eggs create non-balance write-off ledger entries without double-deducting."
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="success"
            loading={submitting}
            disabled={!evaluated.allValid}
            onClick={handleConfirm}
          >
            Confirm Inspection &amp; Update Stock
          </Button>
        </>
      }
    >
      <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1 text-sm">
        {error && <Alert variant="error">{error}</Alert>}

        <Alert variant="warning">
          Confirmation impacts live warehouse inventory:{" "}
          <strong>+{evaluated.totals.sound.toLocaleString()} sound eggs</strong>{" "}
          restored to available stock ·{" "}
          <strong>{evaluated.totals.damaged.toLocaleString()} damaged</strong>{" "}
          &amp;{" "}
          <strong>
            {evaluated.totals.missing.toLocaleString()} net missing
          </strong>{" "}
          logged as 0-delta write-offs
          {evaluated.totals.surplus > 0
            ? ` · +${evaluated.totals.surplus.toLocaleString()} authorized surplus recovered`
            : ""}
          .
        </Alert>

        {evaluated.lines.map((line, index) => (
          <div
            key={line.inventoryItemId}
            className="rounded-md border border-line bg-surface-subtle p-3 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-xs">
              <p className="font-semibold text-ink-primary">
                {line.itemNameSnapshot}
              </p>
              <p className="tabular-nums text-ink-secondary">
                Approved Undelivered:{" "}
                <strong>{line.approvedUndeliveredEggs}</strong> · Driver
                Declared Return: <strong>{line.driverReturnedEggs}</strong> ·
                Driver Shortage: <strong>{line.driverShortageEggs}</strong>
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Physically Received"
                type="number"
                min={0}
                max={line.approvedUndeliveredEggs}
                step={1}
                value={line.warehouseReceivedEggs}
                onChange={(e) =>
                  updateLine(index, "warehouseReceivedEggs", e.target.value)
                }
              />
              <Input
                label="Accepted Sound (Restore)"
                type="number"
                min={0}
                step={1}
                value={line.acceptedSoundEggs}
                onChange={(e) =>
                  updateLine(index, "acceptedSoundEggs", e.target.value)
                }
              />
              <Input
                label="Rejected Damaged (Write-Off)"
                type="number"
                min={0}
                step={1}
                value={line.rejectedDamagedEggs}
                onChange={(e) =>
                  updateLine(index, "rejectedDamagedEggs", e.target.value)
                }
              />
            </div>

            {line.exceedsUndelivered && (
              <p className="text-xs text-status-error">
                Received quantity cannot exceed approved undelivered quantity ({line.approvedUndeliveredEggs}).
              </p>
            )}
            {!line.exceedsUndelivered &&
              Number.isInteger(line.recVal) &&
              !line.partitionOk && (
                <p className="text-xs text-status-error">
                  Accepted Sound + Rejected Damaged must equal Physically Received ({line.recVal}).
                </p>
              )}

            {Number.isInteger(line.finalMissing) &&
              !line.exceedsUndelivered && (
                <p className="text-xs tabular-nums text-ink-secondary">
                  {line.hasSurplus ? (
                    <>
                      Authorized Dock Surplus:{" "}
                      <strong className="text-ink-primary">
                        +{line.surplusEggs} eggs
                      </strong>{" "}
                      recovered over driver count ·{" "}
                    </>
                  ) : line.dockShortage > 0 ? (
                    <>
                      Additional Dock Shortage:{" "}
                      <strong className="text-status-error">
                        {line.dockShortage} eggs
                      </strong>{" "}
                      below driver count ·{" "}
                    </>
                  ) : (
                    <>Matches driver declaration · </>
                  )}
                  Net Missing Write-Off:{" "}
                  <strong>{line.finalMissing} eggs</strong>
                </p>
              )}

            {line.hasSurplus && (
              <div className="space-y-3 rounded-md border border-status-warning bg-surface p-3">
                <Alert variant="warning">
                  Authorized Surplus Detected: Physically received (
                  <strong>{line.recVal}</strong>) exceeds driver&apos;s declared
                  return (<strong>{line.driverReturnedEggs}</strong>) by{" "}
                  <strong>+{line.surplusEggs} eggs</strong> within approved
                  undelivered limit ({line.approvedUndeliveredEggs}). Explicit
                  classification and authorization are required.
                </Alert>

                <label className="flex items-start gap-2.5 text-xs text-ink-primary cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0"
                    checked={Boolean(line.authorizeSurplus)}
                    onChange={(e) =>
                      updateLine(index, "authorizeSurplus", e.target.checked)
                    }
                  />
                  <span>
                    I authorize accepting{" "}
                    <strong>+{line.surplusEggs} surplus eggs</strong> above the
                    driver&apos;s returned count (restoration remains capped at
                    physically verified &amp; approved undelivered limit).
                  </span>
                </label>

                <Select
                  label="Mandatory Surplus Classification"
                  required
                  options={SURPLUS_CLASSIFICATION_OPTIONS}
                  value={line.surplusClassification}
                  onChange={(e) =>
                    updateLine(index, "surplusClassification", e.target.value)
                  }
                />

                <Input
                  label="Mandatory Surplus Justification Reason"
                  required
                  placeholder="Explain why physical warehouse count exceeded driver return (min 5 chars)..."
                  value={line.surplusReason}
                  error={
                    line.needsSurplusReason
                      ? "Minimum 5 characters required."
                      : ""
                  }
                  onChange={(e) =>
                    updateLine(index, "surplusReason", e.target.value)
                  }
                />
              </div>
            )}

            {(line.dockShortage > 0 || line.finalMissing > 0) && (
              <Input
                label="Mandatory Shortage / Net Missing Write-Off Reason"
                required
                placeholder="Explain missing eggs for write-off ledger..."
                value={line.discrepancyReason}
                error={
                  line.needsDiscrepancyReason
                    ? "Minimum 3 characters required."
                    : ""
                }
                onChange={(e) =>
                  updateLine(index, "discrepancyReason", e.target.value)
                }
              />
            )}

            {line.dmgVal > 0 && (
              <Input
                label="Mandatory Damaged Inspection Reason"
                required
                placeholder="e.g. Cracked cartons during return loading..."
                value={line.damageInspectionReason}
                error={
                  line.needsDamageReason ? "Minimum 3 characters required." : ""
                }
                onChange={(e) =>
                  updateLine(index, "damageInspectionReason", e.target.value)
                }
              />
            )}
          </div>
        ))}

        <Textarea
          label="Warehouse Inspection Notes (optional)"
          placeholder="Dock supervisor remarks..."
          value={inspectionNotes}
          onChange={(e) => {
            resetIdempotency();
            setInspectionNotes(e.target.value);
          }}
        />
      </div>
    </Modal>
  );
}

function ReturnCorrectionModalInner({
  deliveryId,
  deliveryReference,
  onClose,
  onSuccess,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    generateActionIdempotencyKey("ret-corr")
  );

  const handleConfirm = async () => {
    if (submitting) return;
    if (reason.trim().length < 3) {
      setError("Correction reason must be at least 3 characters.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const result = await deliveryService.returnWarehouseForCorrection(
        deliveryId,
        reason.trim(),
        idempotencyKey
      );
      onSuccess(result, "return-for-correction");
    } catch (err) {
      setError(err?.message || "Failed to return declaration for correction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={`Return Declaration for Correction — ${deliveryReference}`}
      description="Sends the return back to delivery personnel without updating stock balances so they can resubmit corrected counts."
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={submitting} onClick={handleConfirm}>
            Send Back for Correction
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <Alert variant="error">{error}</Alert>}
        <Textarea
          label="Mandatory Correction Reason"
          required
          placeholder="Describe count mismatch or missing explanation..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export function WarehouseInspectionModals({
  deliveryId,
  deliveryReference,
  warehouseReturn,
  mode,
  onClose,
  onSuccess,
}) {
  if (!mode || !deliveryId) return null;

  if (mode === "inspect" && warehouseReturn) {
    return (
      <InspectWarehouseModalInner
        key={`${deliveryId}-${warehouseReturn.submissionCount}-inspect`}
        deliveryId={deliveryId}
        deliveryReference={deliveryReference}
        warehouseReturn={warehouseReturn}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }

  if (mode === "return-for-correction") {
    return (
      <ReturnCorrectionModalInner
        key={`${deliveryId}-correction`}
        deliveryId={deliveryId}
        deliveryReference={deliveryReference}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }

  return null;
}
