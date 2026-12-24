import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import { WarehouseReturnHistoryCard } from "../../components/delivery/WarehouseReturnHistoryCard.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Spinner,
  Textarea,
} from "../../components/ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  formatDateTime,
  generateActionIdempotencyKey,
  getDeliveryStatusTone,
  getReturnStatusTone,
} from "../../utils/deliveryStatus.js";

const buildInitialDriverReturnLines = (reconciliation, warehouseReturn) => {
  const prevMap = new Map(
    (warehouseReturn?.items || []).map((ri) => [ri.inventoryItem, ri])
  );

  return (reconciliation?.items || []).map((recItem) => {
    const prev = prevMap.get(recItem.inventoryItem);
    return {
      inventoryItemId: recItem.inventoryItem,
      itemNameSnapshot: recItem.itemNameSnapshot,
      eggTypeSnapshot: recItem.eggTypeSnapshot,
      gradeSnapshot: recItem.gradeSnapshot ?? "",
      approvedUndeliveredEggs: recItem.undeliveredEggs,
      approvedReconciledDamagedEggs: recItem.damagedEggs,
      driverReturnedEggs: prev
        ? String(prev.driverReturnedEggs)
        : String(recItem.undeliveredEggs),
      driverShortageEggs: prev ? String(prev.driverShortageEggs) : "0",
      driverDiscrepancyReason: prev ? prev.driverDiscrepancyReason || "" : "",
    };
  });
};

const parseNonNegWhole = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return NaN;
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
};

function ReturnDeclarationForm({
  delivery,
  reconciliation,
  warehouseReturn,
  isResubmit,
  onSubmitted,
}) {
  const [lines, setLines] = useState(() =>
    buildInitialDriverReturnLines(reconciliation, warehouseReturn)
  );
  const [driverNotes, setDriverNotes] = useState(
    warehouseReturn?.driverNotes || ""
  );
  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateActionIdempotencyKey(isResubmit ? "ret-resub" : "ret-sub")
  );

  const resetIdempotency = () =>
    setIdempotencyKey(
      generateActionIdempotencyKey(isResubmit ? "ret-resub" : "ret-sub")
    );

  const evaluated = useMemo(() => {
    const evaluatedLines = lines.map((line) => {
      const retVal = parseNonNegWhole(line.driverReturnedEggs);
      const shortVal = parseNonNegWhole(line.driverShortageEggs);
      const intsOk = Number.isInteger(retVal) && Number.isInteger(shortVal);
      const sumOk = intsOk && retVal + shortVal === line.approvedUndeliveredEggs;
      const missingReason =
        intsOk &&
        shortVal > 0 &&
        line.driverDiscrepancyReason.trim().length < 3;

      return {
        ...line,
        retVal,
        shortVal,
        intsOk,
        sumOk,
        missingReason,
        valid: intsOk && sumOk && !missingReason,
      };
    });

    return {
      lines: evaluatedLines,
      allValid: evaluatedLines.every((l) => l.valid),
    };
  }, [lines]);

  const updateLine = (idx, field, val) => {
    setFormError("");
    resetIdempotency();
    setLines((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [field]: val };
        // Auto-sync complementary shortage when editing returned qty within bounds
        if (field === "driverReturnedEggs") {
          const parsed = parseNonNegWhole(val);
          if (
            Number.isInteger(parsed) &&
            parsed >= 0 &&
            parsed <= row.approvedUndeliveredEggs
          ) {
            next.driverShortageEggs = String(
              row.approvedUndeliveredEggs - parsed
            );
          }
        }
        return next;
      })
    );
  };

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    setFormError("");
    if (!evaluated.allValid) {
      setFormError(
        "Ensure Returned + Shortage equals Approved Undelivered for every item and provide shortage reasons."
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFormError("");

    try {
      const payload = {
        items: evaluated.lines.map((l) => ({
          inventoryItemId: l.inventoryItemId,
          driverReturnedEggs: l.retVal,
          driverShortageEggs: l.shortVal,
          driverDiscrepancyReason: l.driverDiscrepancyReason.trim(),
        })),
        driverNotes: driverNotes.trim(),
      };

      const result = isResubmit
        ? await deliveryService.resubmitWarehouseReturn(
            delivery.id,
            payload,
            idempotencyKey
          )
        : await deliveryService.submitWarehouseReturn(
            delivery.id,
            payload,
            idempotencyKey
          );

      setConfirmOpen(false);
      onSubmitted(result, isResubmit);
    } catch (err) {
      setConfirmOpen(false);
      setFormError(err?.message || "Unable to submit warehouse return.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isResubmit
            ? "Correct & Resubmit Return Declaration"
            : "Declare Physical Return to Warehouse"}
        </CardTitle>
        <CardDescription>
          Enter actual undelivered eggs returning to the warehouse dock. Drivers cannot restore warehouse inventory directly; admin dock inspection is required.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleOpenConfirm} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          {evaluated.lines.map((line, index) => (
            <div
              key={line.inventoryItemId}
              className="rounded-md border border-line bg-surface-subtle p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <div>
                  <p className="font-semibold text-ink-primary">
                    {line.itemNameSnapshot}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    {[line.eggTypeSnapshot, line.gradeSnapshot]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <p className="font-medium text-ink-primary">
                    Approved Undelivered:{" "}
                    {Number(line.approvedUndeliveredEggs).toLocaleString()} eggs
                  </p>
                  <p className="text-ink-secondary">
                    Shop Damaged (Non-returnable):{" "}
                    {Number(line.approvedReconciledDamagedEggs).toLocaleString()} eggs
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Eggs Physically Returning"
                  type="number"
                  min={0}
                  max={line.approvedUndeliveredEggs}
                  step={1}
                  className="min-h-11 text-base"
                  value={line.driverReturnedEggs}
                  onChange={(e) =>
                    updateLine(index, "driverReturnedEggs", e.target.value)
                  }
                />
                <Input
                  label="Declared Shortage"
                  type="number"
                  min={0}
                  max={line.approvedUndeliveredEggs}
                  step={1}
                  className="min-h-11 text-base"
                  value={line.driverShortageEggs}
                  onChange={(e) =>
                    updateLine(index, "driverShortageEggs", e.target.value)
                  }
                />
              </div>

              {line.intsOk && !line.sumOk && (
                <p className="text-xs text-status-error">
                  Returned ({line.retVal}) + Shortage ({line.shortVal}) must equal{" "}
                  {line.approvedUndeliveredEggs}.
                </p>
              )}

              {line.intsOk && line.shortVal > 0 && (
                <Input
                  label="Mandatory Shortage / Discrepancy Reason"
                  required
                  placeholder="Explain missing undelivered eggs..."
                  value={line.driverDiscrepancyReason}
                  error={
                    line.missingReason ? "Minimum 3 characters required." : ""
                  }
                  onChange={(e) =>
                    updateLine(index, "driverDiscrepancyReason", e.target.value)
                  }
                />
              )}
            </div>
          ))}

          <Textarea
            label="Return Handover Notes (optional)"
            placeholder="Any crate or handover remarks..."
            value={driverNotes}
            onChange={(e) => {
              resetIdempotency();
              setDriverNotes(e.target.value);
            }}
          />

          <Button
            type="submit"
            size="lg"
            fullWidth
            variant="primary"
            className="min-h-12 text-base"
            disabled={!evaluated.allValid}
          >
            {isResubmit
              ? "Review & Resubmit Return"
              : "Review & Submit Warehouse Return"}
          </Button>
        </form>
      </CardContent>

      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title={`Confirm Warehouse Return — ${delivery.deliveryReference}`}
        description="Once submitted, warehouse administrators will verify physical counts and update inventory."
        footer={
          <>
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={submitting}
              onClick={handleConfirmSubmit}
            >
              Submit Declaration
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          {evaluated.lines.map((l) => (
            <div
              key={l.inventoryItemId}
              className="flex items-center justify-between rounded border border-line bg-surface-subtle px-3 py-2"
            >
              <span className="font-medium text-ink-primary">
                {l.itemNameSnapshot}
              </span>
              <span className="tabular-nums text-ink-secondary">
                Returning: <strong>{l.retVal}</strong> · Shortage:{" "}
                <strong>{l.shortVal}</strong> / {l.approvedUndeliveredEggs}
              </span>
            </div>
          ))}
        </div>
      </Modal>
    </Card>
  );
}

export function DeliveryReturnPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);

  const loadReturnOverview = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await deliveryService.getDeliveryReturnOverview(id);
      setState({ loading: false, data, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    void loadReturnOverview();
  }, [loadReturnOverview]);

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading warehouse return details" />
      </div>
    );
  }

  if (state.error || !state.data?.delivery) {
    return (
      <div className="space-y-4">
        <Link to={`/delivery/deliveries/${id}`}>
          <Button variant="outline" size="lg" className="min-h-11">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Delivery</span>
          </Button>
        </Link>
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadReturnOverview}>
              Retry
            </Button>
          }
        >
          {state.error?.message || "Unable to load return details."}
        </Alert>
      </div>
    );
  }

  const {
    delivery,
    reconciliation,
    warehouseReturn,
    inventoryMovements,
    eligibility,
  } = state.data;
  const canEdit =
    eligibility?.canDriverSubmitInitial || eligibility?.canDriverResubmit;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={`/delivery/deliveries/${delivery.id}`}>
          <Button variant="outline" size="sm" className="min-h-10">
            <ArrowLeft className="h-4 w-4" />
            <span>Delivery Details</span>
          </Button>
        </Link>

        <div className="flex flex-wrap gap-1.5">
          <Badge tone={getDeliveryStatusTone(delivery.deliveryStatus)}>
            {delivery.deliveryStatus}
          </Badge>
          <Badge
            tone={getReturnStatusTone(eligibility?.effectiveReturnStatus)}
          >
            RET: {eligibility?.effectiveReturnStatus}
          </Badge>
        </div>
      </div>

      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-ink-primary">
          <RotateCcw className="h-5 w-5" />
          <span>Warehouse Return — {delivery.deliveryReference}</span>
        </h1>
        <p className="text-xs text-ink-secondary">
          {delivery.shopSnapshot?.shopName} ·{" "}
          {[delivery.shopSnapshot?.address, delivery.shopSnapshot?.city]
            .filter(Boolean)
            .join(", ")}
        </p>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {!eligibility?.isReconciledAndApproved && (
        <Alert variant="warning">
          Warehouse return opens once quantity reconciliation is APPROVED (RECONCILED).
        </Alert>
      )}

      {eligibility?.isReconciledAndApproved &&
        eligibility?.effectiveReturnStatus === "NOT_REQUIRED" && (
          <Alert variant="success">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                All reconciliation items have zero undelivered eggs — no physical return submission is required for this delivery.
              </span>
            </div>
          </Alert>
        )}

      {eligibility?.effectiveReturnStatus === "RETURNED_FOR_CORRECTION" &&
        warehouseReturn?.inspectionReason && (
          <Alert variant="warning" title="Returned for Correction by Warehouse">
            {warehouseReturn.inspectionReason}
          </Alert>
        )}

      {(eligibility?.effectiveReturnStatus === "SUBMITTED" ||
        eligibility?.effectiveReturnStatus === "RESUBMITTED") && (
        <Alert variant="info">
          Return declaration submitted on{" "}
          {formatDateTime(warehouseReturn?.submittedAt)} and awaiting physical warehouse dock inspection.
        </Alert>
      )}

      {eligibility?.effectiveReturnStatus === "CONFIRMED" &&
        warehouseReturn && (
          <Alert variant="success" title="Warehouse Physical Inspection Confirmed">
            Inspected on {formatDateTime(warehouseReturn.inspectedAt)} ·
            Sound Accepted:{" "}
            <strong>{warehouseReturn.totals?.acceptedSoundEggs}</strong> ·
            Damaged Rejected:{" "}
            <strong>{warehouseReturn.totals?.rejectedDamagedEggs}</strong> ·
            Missing:{" "}
            <strong>{warehouseReturn.totals?.finalMissingEggs}</strong>
          </Alert>
        )}

      {canEdit && reconciliation && (
        <ReturnDeclarationForm
          key={`${delivery.id}-${warehouseReturn?.submissionCount || 0}-${
            eligibility.canDriverResubmit ? "resubmit" : "submit"
          }`}
          delivery={delivery}
          reconciliation={reconciliation}
          warehouseReturn={warehouseReturn}
          isResubmit={Boolean(eligibility.canDriverResubmit)}
          onSubmitted={() => {
            setFeedback({
              variant: "success",
              message: eligibility.canDriverResubmit
                ? "Corrected warehouse return resubmitted for inspection."
                : "Warehouse return submitted for administrator inspection.",
            });
            void loadReturnOverview();
          }}
        />
      )}

      <WarehouseReturnHistoryCard
        warehouseReturn={warehouseReturn}
        inventoryMovements={inventoryMovements}
      />
    </div>
  );
}
