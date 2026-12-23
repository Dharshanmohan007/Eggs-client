import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ClipboardCheck } from "lucide-react";
import { ReconciliationHistoryCard } from "../../components/delivery/ReconciliationHistoryCard.jsx";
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
  getReconciliationStatusTone,
} from "../../utils/deliveryStatus.js";

const buildInitialLineInputs = (delivery, reconciliation) => {
  const recItemMap = new Map(
    (reconciliation?.items || []).map((ri) => [ri.inventoryItem, ri])
  );

  return (delivery?.items || []).map((dItem) => {
    const dispatched =
      dItem.dispatchedEggs > 0 ? dItem.dispatchedEggs : dItem.neededEggs;
    const prev = recItemMap.get(dItem.inventoryItem);
    return {
      inventoryItemId: dItem.inventoryItem,
      itemNameSnapshot: dItem.itemNameSnapshot,
      eggTypeSnapshot: dItem.eggTypeSnapshot,
      gradeSnapshot: dItem.gradeSnapshot ?? "",
      dispatchedEggs: dispatched,
      deliveredEggs: prev ? String(prev.deliveredEggs) : "",
      undeliveredEggs: prev ? String(prev.undeliveredEggs) : "0",
      damagedEggs: prev ? String(prev.damagedEggs) : "0",
      undeliveredReason: prev ? prev.undeliveredReason || "" : "",
      damagedReason: prev ? prev.damagedReason || "" : "",
    };
  });
};

const parseWholeNonNeg = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return NaN;
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
};

function ReconciliationSubmissionForm({
  delivery,
  reconciliation,
  isResubmit,
  onSubmitted,
}) {
  const [lines, setLines] = useState(() =>
    buildInitialLineInputs(delivery, reconciliation)
  );
  const [driverNotes, setDriverNotes] = useState(
    reconciliation?.driverNotes || ""
  );
  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateActionIdempotencyKey(isResubmit ? "rec-resub" : "rec-sub")
  );

  const resetIdempotency = () =>
    setIdempotencyKey(
      generateActionIdempotencyKey(isResubmit ? "rec-resub" : "rec-sub")
    );

  const evaluated = useMemo(() => {
    const evaluatedLines = lines.map((line) => {
      const delVal = parseWholeNonNeg(line.deliveredEggs);
      const undVal = parseWholeNonNeg(line.undeliveredEggs);
      const damVal = parseWholeNonNeg(line.damagedEggs);
      const numsValid =
        Number.isInteger(delVal) &&
        Number.isInteger(undVal) &&
        Number.isInteger(damVal);

      const enteredSum = numsValid ? delVal + undVal + damVal : NaN;
      const diff = numsValid ? line.dispatchedEggs - enteredSum : NaN;
      const balanced = numsValid && diff === 0;
      const missingUndReason =
        numsValid && undVal > 0 && line.undeliveredReason.trim().length < 3;
      const missingDamReason =
        numsValid && damVal > 0 && line.damagedReason.trim().length < 3;

      return {
        ...line,
        delVal,
        undVal,
        damVal,
        numsValid,
        enteredSum,
        diff,
        balanced,
        missingUndReason,
        missingDamReason,
      };
    });

    const allValid = evaluatedLines.every(
      (line) => line.balanced && !line.missingUndReason && !line.missingDamReason
    );

    const totals = evaluatedLines.reduce(
      (acc, line) => ({
        dispatchedEggs: acc.dispatchedEggs + line.dispatchedEggs,
        deliveredEggs:
          acc.deliveredEggs + (line.numsValid ? line.delVal : 0),
        undeliveredEggs:
          acc.undeliveredEggs + (line.numsValid ? line.undVal : 0),
        damagedEggs: acc.damagedEggs + (line.numsValid ? line.damVal : 0),
      }),
      { dispatchedEggs: 0, deliveredEggs: 0, undeliveredEggs: 0, damagedEggs: 0 }
    );

    return {
      lines: evaluatedLines,
      allValid,
      totals,
    };
  }, [lines]);

  const updateLine = (itemId, field, value) => {
    setFormError("");
    resetIdempotency();
    setLines((prev) =>
      prev.map((l) =>
        l.inventoryItemId === itemId ? { ...l, [field]: value } : l
      )
    );
  };

  const handleDeliverAll = (itemId, dispatched) => {
    setFormError("");
    resetIdempotency();
    setLines((prev) =>
      prev.map((l) =>
        l.inventoryItemId === itemId
          ? {
              ...l,
              deliveredEggs: String(dispatched),
              undeliveredEggs: "0",
              damagedEggs: "0",
              undeliveredReason: "",
              damagedReason: "",
            }
          : l
      )
    );
  };

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    setFormError("");

    for (const line of evaluated.lines) {
      if (!line.numsValid) {
        setFormError(
          `Please enter non-negative whole egg numbers for "${line.itemNameSnapshot}".`
        );
        return;
      }
      if (!line.balanced) {
        setFormError(
          `"${line.itemNameSnapshot}" must balance: delivered + undelivered + damaged (${line.enteredSum}) must equal dispatched (${line.dispatchedEggs} eggs).`
        );
        return;
      }
      if (line.missingUndReason) {
        setFormError(
          `Please provide an undelivered reason (min 3 characters) for "${line.itemNameSnapshot}".`
        );
        return;
      }
      if (line.missingDamReason) {
        setFormError(
          `Please provide a damage reason (min 3 characters) for "${line.itemNameSnapshot}".`
        );
        return;
      }
    }

    setConfirmOpen(true);
  };

  const handleSubmitFinal = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFormError("");

    const payload = {
      driverNotes: driverNotes.trim(),
      items: evaluated.lines.map((line) => ({
        inventoryItemId: line.inventoryItemId,
        deliveredEggs: line.delVal,
        undeliveredEggs: line.undVal,
        damagedEggs: line.damVal,
        undeliveredReason:
          line.undVal > 0 ? line.undeliveredReason.trim() : "",
        damagedReason: line.damVal > 0 ? line.damagedReason.trim() : "",
      })),
    };

    try {
      const result = isResubmit
        ? await deliveryService.resubmitReconciliation(
            delivery.id,
            payload,
            idempotencyKey
          )
        : await deliveryService.submitReconciliation(
            delivery.id,
            payload,
            idempotencyKey
          );
      setConfirmOpen(false);
      onSubmitted(result, isResubmit);
    } catch (err) {
      setConfirmOpen(false);
      setFormError(
        err?.message || "Failed to submit reconciliation quantities."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleOpenConfirm} className="space-y-4">
      {formError && <Alert variant="error">{formError}</Alert>}

      {evaluated.lines.map((line) => (
        <Card key={line.inventoryItemId}>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  {line.itemNameSnapshot}
                </CardTitle>
                <CardDescription>
                  {[line.eggTypeSnapshot, line.gradeSnapshot]
                    .filter(Boolean)
                    .join(" · ")}{" "}
                  · Dispatched:{" "}
                  <strong className="text-ink-primary">
                    {line.dispatchedEggs.toLocaleString()} eggs
                  </strong>
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-9"
                onClick={() =>
                  handleDeliverAll(line.inventoryItemId, line.dispatchedEggs)
                }
              >
                All Delivered
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Delivered (eggs)"
                type="number"
                inputMode="numeric"
                min={0}
                max={line.dispatchedEggs}
                step={1}
                required
                className="min-h-11 text-base"
                value={line.deliveredEggs}
                onChange={(e) =>
                  updateLine(
                    line.inventoryItemId,
                    "deliveredEggs",
                    e.target.value
                  )
                }
              />
              <Input
                label="Undelivered (eggs)"
                type="number"
                inputMode="numeric"
                min={0}
                max={line.dispatchedEggs}
                step={1}
                required
                className="min-h-11 text-base"
                value={line.undeliveredEggs}
                onChange={(e) =>
                  updateLine(
                    line.inventoryItemId,
                    "undeliveredEggs",
                    e.target.value
                  )
                }
              />
              <Input
                label="Damaged (eggs)"
                type="number"
                inputMode="numeric"
                min={0}
                max={line.dispatchedEggs}
                step={1}
                required
                className="min-h-11 text-base"
                value={line.damagedEggs}
                onChange={(e) =>
                  updateLine(
                    line.inventoryItemId,
                    "damagedEggs",
                    e.target.value
                  )
                }
              />
            </div>

            <div className="rounded-md border border-line bg-surface-subtle px-3 py-2 text-xs">
              {!line.numsValid ? (
                <span className="text-ink-secondary">
                  Enter whole non-negative egg counts to verify balance against{" "}
                  {line.dispatchedEggs.toLocaleString()} dispatched eggs.
                </span>
              ) : line.balanced ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-status-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Balanced: {line.enteredSum.toLocaleString()} /{" "}
                  {line.dispatchedEggs.toLocaleString()} eggs accounted
                </span>
              ) : line.diff > 0 ? (
                <span className="font-semibold text-status-warning">
                  Remaining unaccounted: {line.diff.toLocaleString()} eggs
                </span>
              ) : (
                <span className="font-semibold text-status-error">
                  Exceeds dispatched quantity by{" "}
                  {Math.abs(line.diff).toLocaleString()} eggs
                </span>
              )}
            </div>

            {line.numsValid && line.undVal > 0 && (
              <Textarea
                label="Undelivered Reason (required)"
                required
                placeholder="Explain why eggs were returned undelivered..."
                maxLength={500}
                value={line.undeliveredReason}
                onChange={(e) =>
                  updateLine(
                    line.inventoryItemId,
                    "undeliveredReason",
                    e.target.value
                  )
                }
              />
            )}

            {line.numsValid && line.damVal > 0 && (
              <Textarea
                label="Damaged Reason (required)"
                required
                placeholder="Describe cause of damage during transit/unloading..."
                maxLength={500}
                value={line.damagedReason}
                onChange={(e) =>
                  updateLine(
                    line.inventoryItemId,
                    "damagedReason",
                    e.target.value
                  )
                }
              />
            )}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Reconciliation Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded border border-line bg-surface-subtle p-2.5">
              <p className="text-ink-secondary">Dispatched</p>
              <p className="text-sm font-semibold text-ink-primary">
                {evaluated.totals.dispatchedEggs.toLocaleString()} eggs
              </p>
            </div>
            <div className="rounded border border-line bg-surface-subtle p-2.5">
              <p className="text-ink-secondary">Delivered</p>
              <p className="text-sm font-semibold text-ink-primary">
                {evaluated.totals.deliveredEggs.toLocaleString()} eggs
              </p>
            </div>
            <div className="rounded border border-line bg-surface-subtle p-2.5">
              <p className="text-ink-secondary">Undelivered</p>
              <p className="text-sm font-semibold text-ink-primary">
                {evaluated.totals.undeliveredEggs.toLocaleString()} eggs
              </p>
            </div>
            <div className="rounded border border-line bg-surface-subtle p-2.5">
              <p className="text-ink-secondary">Damaged</p>
              <p className="text-sm font-semibold text-ink-primary">
                {evaluated.totals.damagedEggs.toLocaleString()} eggs
              </p>
            </div>
          </div>

          <Textarea
            label="Delivery & Reconciliation Notes (optional)"
            placeholder="Additional shopkeeper feedback or handover notes..."
            maxLength={1000}
            value={driverNotes}
            onChange={(e) => {
              setDriverNotes(e.target.value);
              resetIdempotency();
            }}
          />

          <Button
            type="submit"
            size="lg"
            fullWidth
            className="min-h-12 text-base"
            disabled={!evaluated.allValid}
          >
            <ClipboardCheck className="h-5 w-5" />
            <span>
              {isResubmit
                ? "Review & Resubmit Reconciliation"
                : "Review & Submit Reconciliation"}
            </span>
          </Button>
        </CardContent>
      </Card>

      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title={
          isResubmit
            ? "Confirm Corrected Reconciliation Resubmission"
            : "Confirm Reconciliation Submission"
        }
        description={`Submitting ${evaluated.totals.deliveredEggs.toLocaleString()} delivered, ${evaluated.totals.undeliveredEggs.toLocaleString()} undelivered, and ${evaluated.totals.damagedEggs.toLocaleString()} damaged eggs (out of ${evaluated.totals.dispatchedEggs.toLocaleString()} dispatched) for administrator review.`}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              size="lg"
              className="min-h-11"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
            >
              Edit Quantities
            </Button>
            <Button
              size="lg"
              className="min-h-11"
              loading={submitting}
              onClick={handleSubmitFinal}
            >
              Confirm Submit
            </Button>
          </div>
        }
      >
        <p className="text-xs text-ink-secondary">
          Once submitted, this attempt is preserved as a permanent record and sent to administrators for approval.
        </p>
      </Modal>
    </form>
  );
}

export function DeliveryReconciliationPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await deliveryService.getDeliveryReconciliation(id);
      setState({ loading: false, data, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading quantity reconciliation" />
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
            <Button size="sm" variant="outline" onClick={loadData}>
              Retry
            </Button>
          }
        >
          {state.error?.message || "Unable to load reconciliation details."}
        </Alert>
      </div>
    );
  }

  const { delivery, reconciliation, eligibility } = state.data;
  const canEdit = eligibility?.canSubmitInitial || eligibility?.canResubmit;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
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
          <Badge tone={getReconciliationStatusTone(eligibility?.currentStatus)}>
            {eligibility?.currentStatus}
          </Badge>
        </div>
      </div>

      <div>
        <h1 className="text-xl font-semibold text-ink-primary">
          Quantity Reconciliation — {delivery.deliveryReference}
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

      {delivery.deliveryStatus !== "REACHED_SHOP" &&
        delivery.deliveryStatus !== "RECONCILED" && (
          <Alert variant="warning">
            Quantity reconciliation opens once you confirm arrival at the destination shop (REACHED_SHOP).
          </Alert>
        )}

      {eligibility?.currentStatus === "RETURNED_FOR_CORRECTION" &&
        reconciliation?.reviewReason && (
          <Alert variant="warning" title="Returned for Correction by Admin">
            {reconciliation.reviewReason}
          </Alert>
        )}

      {eligibility?.currentStatus === "SUBMITTED" ||
      eligibility?.currentStatus === "RESUBMITTED" ? (
        <Alert variant="info">
          Reconciliation submitted on {formatDateTime(reconciliation?.submittedAt)} and awaiting administrator verification.
        </Alert>
      ) : null}

      {eligibility?.currentStatus === "APPROVED" && (
        <Alert variant="success">
          Reconciliation approved on {formatDateTime(reconciliation?.reviewedAt)}. Delivery quantities are locked and verified.
        </Alert>
      )}

      {eligibility?.currentStatus === "REJECTED" && (
        <Alert variant="error" title="Reconciliation Rejected">
          {reconciliation?.reviewReason ||
            "Rejected by administrator. Contact operations admin for guidance."}
        </Alert>
      )}

      {canEdit && (
        <ReconciliationSubmissionForm
          key={`${delivery.id}-${reconciliation?.submissionCount || 0}-${
            eligibility.canResubmit ? "resubmit" : "submit"
          }`}
          delivery={delivery}
          reconciliation={reconciliation}
          isResubmit={Boolean(eligibility.canResubmit)}
          onSubmitted={(result, wasResubmit) => {
            setState({
              loading: false,
              data: {
                delivery: result.delivery,
                reconciliation: result.reconciliation,
                eligibility: {
                  currentStatus: result.reconciliation.status,
                  canSubmitInitial: false,
                  canResubmit: false,
                  canReview: true,
                },
              },
              error: null,
            });
            setFeedback({
              variant: "success",
              message: wasResubmit
                ? "Corrected quantities resubmitted for administrator review."
                : "Reconciliation submitted for administrator review.",
            });
          }}
        />
      )}

      <ReconciliationHistoryCard reconciliation={reconciliation} />
    </div>
  );
}
