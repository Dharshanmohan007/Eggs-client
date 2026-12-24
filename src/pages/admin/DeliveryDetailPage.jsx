import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  IndianRupee,
  Lock,
  RefreshCw,
  RotateCcw,
  Truck,
} from "lucide-react";
import { DeliveryBillingSummaryCard } from "../../components/delivery/DeliveryBillingSummaryCard.jsx";
import { DeliveryClosureModal } from "../../components/delivery/DeliveryClosureModal.jsx";
import { DeliveryTimelineCard } from "../../components/delivery/DeliveryTimelineCard.jsx";
import { DispatchConfirmModal } from "../../components/delivery/DispatchConfirmModal.jsx";
import { PaymentEvidencePreviewModal } from "../../components/delivery/PaymentEvidencePreviewModal.jsx";
import { PaymentRecordsListCard } from "../../components/delivery/PaymentRecordsListCard.jsx";
import { PaymentSubmissionFormCard } from "../../components/delivery/PaymentSubmissionFormCard.jsx";
import { PaymentVerifyModals } from "../../components/delivery/PaymentVerifyModals.jsx";
import { ReconciliationHistoryCard } from "../../components/delivery/ReconciliationHistoryCard.jsx";
import { ReconciliationReviewModals } from "../../components/delivery/ReconciliationReviewModals.jsx";
import { WarehouseInspectionModals } from "../../components/delivery/WarehouseInspectionModals.jsx";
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
  Modal,
  PageHeader,
  Select,
  Spinner,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatDateTime,
  formatUnitQuantity,
  getAssignmentStatusTone,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
  getReconciliationStatusTone,
  getReservationStatusTone,
  getReturnStatusTone,
} from "../../utils/deliveryStatus.js";

export function DeliveryDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [state, setState] = useState({
    loading: true,
    delivery: null,
    reconciliation: null,
    eligibility: null,
    paymentsOverview: null,
    returnOverview: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(
    location.state?.justCreated
      ? { variant: "success", message: location.state.justCreated }
      : null
  );

  const [reassignModal, setReassignModal] = useState({
    open: false,
    loadingDrivers: false,
    drivers: [],
    deliveryPersonnelId: "",
    deliveryInstructions: "",
    adminNotes: "",
    error: "",
    submitting: false,
  });

  const [cancelModal, setCancelModal] = useState({
    open: false,
    reason: "",
    error: "",
    submitting: false,
  });

  const [expiring, setExpiring] = useState(false);
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [reviewModalMode, setReviewModalMode] = useState(null);
  const [showAdminPaymentForm, setShowAdminPaymentForm] = useState(false);
  const [evidencePayment, setEvidencePayment] = useState(null);
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [inspectModalMode, setInspectModalMode] = useState(null);
  const [closureModalOpen, setClosureModalOpen] = useState(false);

  const loadDelivery = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [result, paymentsOverview, returnOverview] = await Promise.all([
        deliveryService.getDeliveryReconciliation(id),
        deliveryService.getDeliveryPaymentsOverview(id),
        deliveryService.getDeliveryReturnOverview(id),
      ]);
      setState({
        loading: false,
        delivery: result.delivery,
        reconciliation: result.reconciliation,
        eligibility: result.eligibility,
        paymentsOverview,
        returnOverview,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    void loadDelivery();
  }, [loadDelivery]);

  const openReassignModal = async () => {
    if (!state.delivery) return;
    setReassignModal({
      open: true,
      loadingDrivers: true,
      drivers: [],
      deliveryPersonnelId: "",
      deliveryInstructions: state.delivery.deliveryInstructions || "",
      adminNotes: state.delivery.adminNotes || "",
      error: "",
      submitting: false,
    });

    try {
      const res = await deliveryService.listAvailablePersonnel({ limit: 100 });
      setReassignModal((prev) => ({
        ...prev,
        loadingDrivers: false,
        drivers: res.users,
      }));
    } catch (error) {
      setReassignModal((prev) => ({
        ...prev,
        loadingDrivers: false,
        error: error?.message || "Failed to load available personnel.",
      }));
    }
  };

  const handleConfirmReassign = async () => {
    if (reassignModal.submitting) return;
    if (!reassignModal.deliveryPersonnelId) {
      setReassignModal((prev) => ({
        ...prev,
        error: "Please select an available delivery personnel account.",
      }));
      return;
    }

    setReassignModal((prev) => ({ ...prev, submitting: true, error: "" }));
    try {
      const updated = await deliveryService.reassignDelivery(id, {
        deliveryPersonnelId: reassignModal.deliveryPersonnelId,
        deliveryInstructions: reassignModal.deliveryInstructions.trim(),
        adminNotes: reassignModal.adminNotes.trim(),
      });
      setState((prev) => ({ ...prev, loading: false, delivery: updated, error: null }));
      setFeedback({
        variant: "success",
        message: `Delivery reassigned (Cycle ${updated.assignmentCycle}) and inventory freshly reserved.`,
      });
      setReassignModal((prev) => ({
        ...prev,
        open: false,
        submitting: false,
      }));
    } catch (error) {
      setReassignModal((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Failed to reassign delivery.",
      }));
    }
  };

  const handleConfirmCancel = async () => {
    if (cancelModal.submitting) return;
    const reason = cancelModal.reason.trim();
    if (reason.length < 3) {
      setCancelModal((prev) => ({
        ...prev,
        error: "Cancellation reason must be at least 3 characters.",
      }));
      return;
    }

    setCancelModal((prev) => ({ ...prev, submitting: true, error: "" }));
    try {
      const updated = await deliveryService.cancelDelivery(id, reason);
      setState((prev) => ({ ...prev, loading: false, delivery: updated, error: null }));
      setFeedback({
        variant: "success",
        message:
          "Delivery cancelled. Reserved stock has been released back to available inventory.",
      });
      setCancelModal({
        open: false,
        reason: "",
        error: "",
        submitting: false,
      });
    } catch (error) {
      setCancelModal((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Failed to cancel delivery.",
      }));
    }
  };

  const handleProcessSingleExpiry = async () => {
    if (expiring) return;
    setExpiring(true);
    setFeedback(null);
    try {
      const updated = await deliveryService.expireSingleDelivery(id);
      setState((prev) => ({ ...prev, loading: false, delivery: updated, error: null }));
      setFeedback({
        variant: "success",
        message:
          "Expired assignment processed. Reserved stock and personnel availability have been restored.",
      });
    } catch (error) {
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to process expiry.",
      });
    } finally {
      setExpiring(false);
    }
  };

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading delivery details" />
      </div>
    );
  }

  if (state.error || !state.delivery) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.ADMIN_DELIVERIES}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Deliveries</span>
          </Button>
        </Link>
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadDelivery}>
              Retry
            </Button>
          }
        >
          {state.error?.message || "Delivery not found."}
        </Alert>
      </div>
    );
  }

  const d = state.delivery;
  const canDispatch =
    d.deliveryStatus === "ACCEPTED" &&
    d.assignmentStatus === "ACCEPTED" &&
    d.reservationStatus === "RESERVED";
  const canReassign = ["CREATED", "RESERVED", "ASSIGNED"].includes(
    d.deliveryStatus
  );
  const canCancel = [
    "CREATED",
    "RESERVED",
    "ASSIGNED",
    "ACCEPTED",
  ].includes(d.deliveryStatus);
  const showProcessExpiry =
    d.assignmentStatus === "PENDING_ACCEPTANCE" && d.isAssignmentOverdue;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Delivery ${d.deliveryReference}`}
        description={`Created ${formatDateTime(d.createdAt)} · Cycle ${d.assignmentCycle}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.ADMIN_DELIVERIES}>
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4" />
                <span>All Deliveries</span>
              </Button>
            </Link>
            {canDispatch && (
              <Button onClick={() => setDispatchModalOpen(true)}>
                <Truck className="h-4 w-4" />
                <span>Confirm Warehouse Dispatch</span>
              </Button>
            )}
            {showProcessExpiry && (
              <Button
                variant="outline"
                loading={expiring}
                onClick={handleProcessSingleExpiry}
              >
                <Clock className="h-4 w-4" />
                <span>Process Expiry</span>
              </Button>
            )}
            {canReassign && (
              <Button variant="outline" onClick={openReassignModal}>
                <RefreshCw className="h-4 w-4" />
                <span>Reassign Driver</span>
              </Button>
            )}
            {canCancel && (
              <Button
                variant="danger"
                onClick={() =>
                  setCancelModal({
                    open: true,
                    reason: "",
                    error: "",
                    submitting: false,
                  })
                }
              >
                <Ban className="h-4 w-4" />
                <span>Cancel Delivery</span>
              </Button>
            )}
          </div>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {showProcessExpiry && (
        <Alert variant="warning">
          This pending assignment passed its acceptance deadline ({formatDateTime(d.assignmentExpiresAt)}). Click &quot;Process Expiry&quot; or reassign directly to release stock and clean up this cycle.
        </Alert>
      )}

      {canDispatch && (
        <Alert variant="info">
          Driver accepted this delivery. Review the reserved items and confirm warehouse dispatch once eggs are loaded.
        </Alert>
      )}

      {/* Three separated status axes */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 space-y-1.5">
            <p className="text-xs font-medium text-ink-secondary">
              Delivery Lifecycle Status
            </p>
            <div>
              <Badge tone={getDeliveryStatusTone(d.deliveryStatus)}>
                {d.deliveryStatus}
              </Badge>
            </div>
            {d.acceptedAt && (
              <p className="text-xs text-ink-secondary">
                Accepted: {formatDateTime(d.acceptedAt)}
              </p>
            )}
            {d.dispatchedAt && (
              <p className="text-xs text-ink-secondary">
                Dispatched: {formatDateTime(d.dispatchedAt)}
                {d.dispatchedBy?.fullName
                  ? ` by ${d.dispatchedBy.fullName}`
                  : ""}
              </p>
            )}
            {d.startedAt && (
              <p className="text-xs text-ink-secondary">
                Journey Started: {formatDateTime(d.startedAt)}
              </p>
            )}
            {d.reachedShopAt && (
              <p className="text-xs text-ink-secondary">
                Reached Shop: {formatDateTime(d.reachedShopAt)}
              </p>
            )}
            {d.returnStatus && d.returnStatus !== "NOT_APPLICABLE" && (
              <div className="pt-1 flex items-center gap-1.5">
                <span className="text-xs text-ink-secondary">Return:</span>
                <Badge tone={getReturnStatusTone(d.returnStatus)}>
                  {d.returnStatus}
                </Badge>
              </div>
            )}
            {d.completedAt && (
              <p className="text-xs text-ink-secondary">
                Completed: {formatDateTime(d.completedAt)}
              </p>
            )}
            {d.cancelledAt && (
              <p className="text-xs text-ink-secondary">
                Cancelled: {formatDateTime(d.cancelledAt)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1.5">
            <p className="text-xs font-medium text-ink-secondary">
              Assignment Status (Cycle {d.assignmentCycle})
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                tone={getAssignmentStatusTone(
                  d.assignmentStatus,
                  d.isAssignmentOverdue
                )}
              >
                {d.assignmentStatus}
              </Badge>
              {d.isAssignmentOverdue &&
                d.assignmentStatus === "PENDING_ACCEPTANCE" && (
                  <Badge tone="error">OVERDUE</Badge>
                )}
            </div>
            {d.assignmentExpiresAt && (
              <p className="text-xs text-ink-secondary">
                Deadline: {formatDateTime(d.assignmentExpiresAt)}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1.5">
            <p className="text-xs font-medium text-ink-secondary">
              Inventory Reservation Status
            </p>
            <div>
              <Badge tone={getReservationStatusTone(d.reservationStatus)}>
                {d.reservationStatus}
              </Badge>
            </div>
            <p className="text-xs text-ink-secondary">
              Total load:{" "}
              <strong>
                {Number(d.totalRequestedBaseEggs || 0).toLocaleString()} eggs
              </strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Reason callouts for rejection / cancellation */}
      {d.rejectionReason && (
        <Alert variant="warning" title="Latest Rejection Reason">
          {d.rejectionReason}
        </Alert>
      )}
      {d.cancellationReason && (
        <Alert variant="error" title="Cancellation Reason">
          {d.cancellationReason}
        </Alert>
      )}

      {/* Shop snapshot + Assigned Driver */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shop Snapshot (Immutable at Creation)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <p className="font-semibold text-ink-primary">
              {d.shopSnapshot?.shopName}
            </p>
            <p className="text-ink-secondary">
              Owner: {d.shopSnapshot?.ownerName} · {d.shopSnapshot?.phone}
            </p>
            <p className="text-ink-secondary">
              {[
                d.shopSnapshot?.address,
                d.shopSnapshot?.area,
                d.shopSnapshot?.city,
                d.shopSnapshot?.state,
                d.shopSnapshot?.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            {d.shop?.id && (
              <div className="pt-2">
                <Link
                  to={`/admin/shops/${d.shop.id}`}
                  className="text-xs font-medium text-ink-primary underline"
                >
                  Open Shop Record
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assigned Delivery Personnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {d.assignedDeliveryPersonnel ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-ink-primary">
                    {d.assignedDeliveryPersonnel.fullName}
                  </p>
                  {d.assignedDeliveryPersonnel.availabilityStatus && (
                    <Badge tone="neutral">
                      {d.assignedDeliveryPersonnel.availabilityStatus}
                    </Badge>
                  )}
                </div>
                <p className="text-ink-secondary">
                  {d.assignedDeliveryPersonnel.phone || "—"} ·{" "}
                  {d.assignedDeliveryPersonnel.email}
                </p>
                {d.assignedDeliveryPersonnel.id && (
                  <div className="pt-1">
                    <Link
                      to={`/admin/delivery-personnel/${d.assignedDeliveryPersonnel.id}`}
                      className="text-xs font-medium text-ink-primary underline"
                    >
                      View Driver Profile
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <p className="text-ink-secondary">No personnel assigned.</p>
            )}
            <div className="border-t border-line pt-2 text-xs text-ink-secondary space-y-1">
              <p>
                <strong>Delivery Instructions:</strong>{" "}
                {d.deliveryInstructions || "None"}
              </p>
              <p>
                <strong>Admin Notes:</strong> {d.adminNotes || "None"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Snapshots Table */}
      <Card>
        <CardHeader>
          <CardTitle>Reserved Egg Items & Packaging Snapshots</CardTitle>
          <CardDescription>
            Historical product details and packaging conversion factors frozen when this delivery was created.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">Product Snapshot</th>
                  <th className="px-4 py-2.5">Requested Qty</th>
                  <th className="px-4 py-2.5">Conversion Factor</th>
                  <th className="px-4 py-2.5">Packaging Snapshot</th>
                  <th className="px-4 py-2.5 text-right">Price / Egg</th>
                  <th className="px-4 py-2.5 text-right">Needed Eggs</th>
                  <th className="px-4 py-2.5 text-right">Dispatched Eggs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(d.items || []).map((item) => (
                  <tr key={item.inventoryItem}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-primary">
                        {item.itemNameSnapshot}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {[item.eggTypeSnapshot, item.gradeSnapshot]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-primary">
                      {formatUnitQuantity(
                        item.requestedQuantity,
                        item.requestedUnit
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">
                      ×{Number(item.conversionFactorUsed).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      1 tray={item.packagingSnapshot?.eggsPerTray} · box=
                      {item.packagingSnapshot?.traysPerBox}t · rack=
                      {item.packagingSnapshot?.traysPerRack}t
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      <p className="font-medium text-ink-primary">
                        {formatPaiseToInr(item.pricePerEggPaise)}
                      </p>
                      <p className="text-[11px] text-ink-secondary">
                        {item.priceSource || "UNPRICED"}
                      </p>
                      {item.priceOverrideReason && (
                        <p className="text-[11px] text-ink-secondary">
                          {item.priceOverrideReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink-primary">
                      {Number(item.neededEggs).toLocaleString()} eggs
                    </td>
                    <td className="px-4 py-3 text-right text-ink-primary">
                      {item.dispatchedEggs > 0
                        ? `${Number(item.dispatchedEggs).toLocaleString()} eggs`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {(d.deliveryStatus === "REACHED_SHOP" ||
        d.deliveryStatus === "RECONCILED" ||
        Boolean(state.reconciliation)) && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>Delivered Quantity Reconciliation</CardTitle>
                  <Badge
                    tone={getReconciliationStatusTone(
                      state.reconciliation?.status || d.reconciliationStatus
                    )}
                  >
                    {state.reconciliation?.status || d.reconciliationStatus}
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  Canonical unit: INDIVIDUAL_EGGS. Undelivered eggs remain Pending Warehouse Return and damaged eggs remain Pending Damage Write-Off; sellable inventory balances remain untouched in Phase 6.
                </CardDescription>
              </div>
              {state.eligibility?.canReview && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => setReviewModalMode("approve")}>
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setReviewModalMode("return")}
                  >
                    Return for Correction
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => setReviewModalMode("reject")}
                  >
                    Reject
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {!state.reconciliation ? (
                <Alert variant="info">
                  Assigned delivery personnel has not submitted delivered, undelivered, and damaged egg quantities yet.
                </Alert>
              ) : (
                <>
                  {state.reconciliation.reviewReason && (
                    <Alert
                      variant={
                        state.reconciliation.status === "REJECTED"
                          ? "error"
                          : state.reconciliation.status === "APPROVED"
                          ? "success"
                          : "warning"
                      }
                      title={`Administrator Review (${state.reconciliation.status})`}
                    >
                      {state.reconciliation.reviewReason}
                    </Alert>
                  )}

                  <div className="overflow-x-auto rounded-md border border-line">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                        <tr>
                          <th className="px-4 py-2.5">Product</th>
                          <th className="px-4 py-2.5 text-right">Dispatched</th>
                          <th className="px-4 py-2.5 text-right">Delivered</th>
                          <th className="px-4 py-2.5 text-right">Pending Return</th>
                          <th className="px-4 py-2.5 text-right">Pending Damage</th>
                          <th className="px-4 py-2.5">Reasons</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {(state.reconciliation.items || []).map((ri) => (
                          <tr key={ri.inventoryItem}>
                            <td className="px-4 py-2.5 font-medium text-ink-primary">
                              {ri.itemNameSnapshot}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {Number(ri.dispatchedEggs).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold">
                              {Number(ri.deliveredEggs).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {Number(ri.pendingWarehouseReturnEggs).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {Number(ri.pendingDamageWriteOffEggs).toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-ink-secondary space-y-0.5">
                              {ri.undeliveredReason && (
                                <p>
                                  <strong>Undelivered:</strong> {ri.undeliveredReason}
                                </p>
                              )}
                              {ri.damagedReason && (
                                <p>
                                  <strong>Damaged:</strong> {ri.damagedReason}
                                </p>
                              )}
                              {!ri.undeliveredReason && !ri.damagedReason && "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <ReconciliationHistoryCard reconciliation={state.reconciliation} />
        </div>
      )}

      {state.paymentsOverview && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-ink-secondary" />
              <h2 className="text-base font-semibold text-ink-primary">
                Payment Collection &amp; Verification
              </h2>
              {d.paymentStatus && (
                <Badge tone={getDeliveryPaymentStatusTone(d.paymentStatus)}>
                  PAY: {d.paymentStatus}
                </Badge>
              )}
            </div>

            {state.paymentsOverview.eligibility?.canSubmitPayment && (
              <Button
                size="sm"
                variant={showAdminPaymentForm ? "outline" : "primary"}
                onClick={() => setShowAdminPaymentForm((prev) => !prev)}
              >
                <IndianRupee className="h-4 w-4" />
                <span>
                  {showAdminPaymentForm
                    ? "Hide Direct Payment Form"
                    : "Record Direct Counter Payment"}
                </span>
              </Button>
            )}
          </div>

          <DeliveryBillingSummaryCard
            financialSummary={state.paymentsOverview.financialSummary}
            eligibility={state.paymentsOverview.eligibility}
          />

          {showAdminPaymentForm &&
            state.paymentsOverview.eligibility?.canSubmitPayment && (
              <PaymentSubmissionFormCard
                key={`${d.id}-${state.paymentsOverview.financialSummary?.availableHeadroomPaise}-${state.paymentsOverview.payments?.length || 0}`}
                deliveryId={d.id}
                deliveryReference={d.deliveryReference}
                availableHeadroomPaise={
                  state.paymentsOverview.eligibility.availableHeadroomPaise
                }
                isAdminMode
                onSuccess={(result) => {
                  setShowAdminPaymentForm(false);
                  setFeedback({
                    variant: "success",
                    message: `Admin direct payment ${formatPaiseToInr(
                      result?.payment?.amountPaise
                    )} (${result?.payment?.paymentMethod}) recorded with status PENDING_VERIFICATION.`,
                  });
                  void loadDelivery();
                }}
              />
            )}

          <PaymentRecordsListCard
            payments={state.paymentsOverview.payments}
            onInspectEvidence={(payment) => setEvidencePayment(payment)}
            canVerify
            onOpenVerify={(payment) =>
              setVerifyTarget({ payment, mode: "verify" })
            }
            onOpenReject={(payment) =>
              setVerifyTarget({ payment, mode: "reject" })
            }
          />
        </div>
      )}

      {state.returnOverview &&
        d.reconciliationStatus === "APPROVED" &&
        (d.deliveryStatus === "RECONCILED" ||
          d.deliveryStatus === "COMPLETED") && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-4 w-4 text-ink-secondary" />
                    <CardTitle>Warehouse Return &amp; Inspection</CardTitle>
                    <Badge
                      tone={getReturnStatusTone(
                        state.returnOverview.eligibility?.effectiveReturnStatus ||
                          d.returnStatus
                      )}
                    >
                      RET:{" "}
                      {state.returnOverview.eligibility?.effectiveReturnStatus ||
                        d.returnStatus}
                    </Badge>
                  </div>
                  <CardDescription>
                    Physical return verification, stock restoration for sound eggs, and write-offs for damaged or missing quantities.
                  </CardDescription>
                </div>

                {state.returnOverview.eligibility?.canAdminInspect && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setInspectModalMode("inspect")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Inspect &amp; Confirm Return</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setInspectModalMode("return-for-correction")
                      }
                    >
                      <span>Return for Correction</span>
                    </Button>
                  </div>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                {state.returnOverview.eligibility?.effectiveReturnStatus ===
                  "NOT_REQUIRED" && (
                  <Alert variant="info">
                    Zero approved undelivered eggs — no physical warehouse return is required.
                    {(state.returnOverview.reconciliation?.totals
                      ?.damagedEggs ?? 0) > 0
                      ? d.reconciledDamageWriteOffRecordedAt
                        ? ` Reconciled damaged eggs (${state.returnOverview.reconciliation.totals.damagedEggs}) have been recorded as a non-stock write-off movement.`
                        : ` Reconciled damaged eggs (${state.returnOverview.reconciliation.totals.damagedEggs}) will be recorded as a non-stock write-off movement upon closure.`
                      : ""}
                  </Alert>
                )}

                {state.returnOverview.eligibility?.effectiveReturnStatus ===
                  "PENDING_RETURN" && (
                  <Alert variant="info">
                    Waiting for assigned driver to submit returned undelivered eggs (
                    {Number(
                      state.returnOverview.reconciliation?.totals
                        ?.undeliveredEggs || 0
                    ).toLocaleString()}{" "}
                    eggs approved as undelivered).
                  </Alert>
                )}

                {state.returnOverview.eligibility?.effectiveReturnStatus ===
                  "RETURNED_FOR_CORRECTION" &&
                  state.returnOverview.warehouseReturn?.inspectionReason && (
                    <Alert
                      variant="warning"
                      title="Returned to Driver for Correction"
                    >
                      {state.returnOverview.warehouseReturn.inspectionReason}
                    </Alert>
                  )}

                {state.returnOverview.warehouseReturn && (
                  <div className="overflow-x-auto rounded-md border border-line">
                    <table className="min-w-full divide-y divide-line text-sm">
                      <thead className="bg-surface-subtle text-left text-xs font-semibold text-ink-secondary">
                        <tr>
                          <th className="px-3 py-2">Product</th>
                          <th className="px-3 py-2 text-right">
                            Undelivered
                          </th>
                          <th className="px-3 py-2 text-right">
                            Driver Ret / Short
                          </th>
                          <th className="px-3 py-2 text-right">Received</th>
                          <th className="px-3 py-2 text-right">Dock Diff</th>
                          <th className="px-3 py-2 text-right">Sound (+)</th>
                          <th className="px-3 py-2 text-right">Damaged</th>
                          <th className="px-3 py-2 text-right">Missing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {(state.returnOverview.warehouseReturn.items || []).map(
                          (ri) => (
                            <tr key={ri.inventoryItem}>
                              <td className="px-3 py-2 font-medium text-ink-primary">
                                {ri.itemNameSnapshot}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {ri.approvedUndeliveredEggs}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {ri.driverReturnedEggs} /{" "}
                                <span className="text-status-warning">
                                  {ri.driverShortageEggs}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {ri.warehouseReceivedEggs ?? "—"}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums text-xs">
                                {(ri.warehouseSurplusEggs ?? 0) > 0 ? (
                                  <Badge tone="info">
                                    Surplus +{ri.warehouseSurplusEggs}
                                  </Badge>
                                ) : (ri.warehouseShortageEggs ?? 0) > 0 ? (
                                  <span className="text-status-error">
                                    Short {ri.warehouseShortageEggs}
                                  </span>
                                ) : ri.warehouseReceivedEggs !== null ? (
                                  "—"
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums font-semibold text-status-success">
                                {ri.acceptedSoundEggs ?? "—"}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {ri.rejectedDamagedEggs ?? "—"}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums text-status-error">
                                {ri.finalMissingEggs ?? "—"}
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {(state.returnOverview.warehouseReturn ||
                  (state.returnOverview.inventoryMovements || []).length >
                    0) && (
                  <WarehouseReturnHistoryCard
                    warehouseReturn={state.returnOverview.warehouseReturn}
                    inventoryMovements={state.returnOverview.inventoryMovements}
                  />
                )}
              </CardContent>
            </Card>

            {/* Final Delivery Closure Card */}
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-ink-secondary" />
                    <CardTitle>Final Delivery Closure</CardTitle>
                    <Badge
                      tone={
                        d.deliveryStatus === "COMPLETED"
                          ? "success"
                          : "warning"
                      }
                    >
                      {d.deliveryStatus === "COMPLETED" ? "CLOSED" : "OPEN"}
                    </Badge>
                  </div>
                  <CardDescription>
                    Close this delivery after warehouse return clearance and verified payment (or authorized credit / legacy exception).
                  </CardDescription>
                </div>

                {d.deliveryStatus === "RECONCILED" &&
                  state.returnOverview.eligibility?.closure && (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={
                        !state.returnOverview.eligibility.closure
                          .canStandardClose &&
                        !state.returnOverview.eligibility.closure
                          .canCreditClose &&
                        !state.returnOverview.eligibility.closure.canLegacyClose
                      }
                      onClick={() => setClosureModalOpen(true)}
                    >
                      <Lock className="h-4 w-4" />
                      <span>
                        {state.returnOverview.eligibility.closure.canCreditClose
                          ? "Authorize Credit & Close"
                          : state.returnOverview.eligibility.closure
                              .canLegacyClose
                          ? "Authorize Legacy Closure"
                          : "Close Delivery"}
                      </span>
                    </Button>
                  )}
              </CardHeader>

              <CardContent className="space-y-3 text-sm">
                {d.deliveryStatus === "COMPLETED" ? (
                  <div className="space-y-3">
                    <Alert variant="success" title="Delivery Completed & Closed">
                      Closed at {formatDateTime(d.closedAt || d.completedAt)}
                      {d.closedBy?.fullName
                        ? ` by ${d.closedBy.fullName}`
                        : ""}
                      .
                      {d.closureNotes ? ` Notes: ${d.closureNotes}` : ""}
                    </Alert>

                    {d.creditClosure?.authorized && (
                      <Alert
                        variant="warning"
                        title="Authorized Credit Closure"
                      >
                        <p>
                          Closed with outstanding credit snapshot of{" "}
                          <strong>
                            {formatPaiseToInr(
                              d.creditClosure.outstandingBalanceAtClosurePaise
                            )}
                          </strong>{" "}
                          · Current outstanding:{" "}
                          <strong>
                            {formatPaiseToInr(
                              state.paymentsOverview?.financialSummary
                                ?.outstandingPaise ?? 0
                            )}
                          </strong>
                        </p>
                        <p className="mt-1 text-xs">
                          Authorized by{" "}
                          {d.creditClosure.authorizedBy?.fullName || "Admin"} on{" "}
                          {formatDateTime(d.creditClosure.authorizedAt)} — Reason:{" "}
                          {d.creditClosure.reason}
                        </p>
                      </Alert>
                    )}

                    {d.legacyUnpricedClosure?.authorized && (
                      <Alert
                        variant="warning"
                        title="Authorized Legacy Unpriced Closure"
                      >
                        Authorized by{" "}
                        {d.legacyUnpricedClosure.authorizedBy?.fullName ||
                          "Admin"}{" "}
                        on{" "}
                        {formatDateTime(d.legacyUnpricedClosure.authorizedAt)} —
                        Reason: {d.legacyUnpricedClosure.reason}
                      </Alert>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-2 text-xs text-ink-secondary sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-md border border-line bg-surface-subtle p-2.5">
                      <span className="block font-medium text-ink-primary">
                        Reconciliation
                      </span>
                      <span>
                        {state.returnOverview.eligibility?.closure
                          ?.reconciliationApproved
                          ? "Approved"
                          : "Pending"}
                      </span>
                    </div>
                    <div className="rounded-md border border-line bg-surface-subtle p-2.5">
                      <span className="block font-medium text-ink-primary">
                        Warehouse Return
                      </span>
                      <span>
                        {state.returnOverview.eligibility?.closure?.returnCleared
                          ? `Cleared (${state.returnOverview.eligibility.effectiveReturnStatus})`
                          : `Blocked (${state.returnOverview.eligibility?.effectiveReturnStatus})`}
                      </span>
                    </div>
                    <div className="rounded-md border border-line bg-surface-subtle p-2.5">
                      <span className="block font-medium text-ink-primary">
                        Pending Payments
                      </span>
                      <span>
                        {state.returnOverview.eligibility?.closure
                          ?.hasPendingPayments
                          ? "Blocked — Verify/Reject pending payments first"
                          : "None pending"}
                      </span>
                    </div>
                    <div className="rounded-md border border-line bg-surface-subtle p-2.5">
                      <span className="block font-medium text-ink-primary">
                        Settlement Policy
                      </span>
                      <span>
                        {state.returnOverview.eligibility?.closure
                          ?.isUnpricedLegacy
                          ? "Legacy unpriced — Exception required"
                          : (state.returnOverview.eligibility?.closure
                              ?.outstandingPaise ?? 0) === 0
                          ? "Settled (₹0.00)"
                          : `Credit Exception (${formatPaiseToInr(
                              state.returnOverview.eligibility?.closure
                                ?.outstandingPaise
                            )} due)`}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

      <DeliveryTimelineCard delivery={d} />

      {/* Assignment History */}
      <Card>
        <CardHeader>
          <CardTitle>Assignment Cycle History</CardTitle>
          <CardDescription>
            Auditable history of all personnel assignment attempts, rejections, expiries, and reassignments.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-line bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5">Cycle</th>
                  <th className="px-4 py-2.5">Personnel</th>
                  <th className="px-4 py-2.5">Assigned</th>
                  <th className="px-4 py-2.5">Deadline</th>
                  <th className="px-4 py-2.5">Outcome</th>
                  <th className="px-4 py-2.5">Responded</th>
                  <th className="px-4 py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(d.assignmentHistory || []).map((entry) => (
                  <tr key={entry.cycle}>
                    <td className="px-4 py-3 font-medium">#{entry.cycle}</td>
                    <td className="px-4 py-3">
                      {entry.deliveryPersonnel?.fullName || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      {formatDateTime(entry.assignedAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      {formatDateTime(entry.expiresAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          entry.outcome === "ACCEPTED"
                            ? "success"
                            : entry.outcome === "PENDING"
                            ? "warning"
                            : entry.outcome === "REJECTED" ||
                              entry.outcome === "EXPIRED" ||
                              entry.outcome === "CANCELLED"
                            ? "error"
                            : "neutral"
                        }
                      >
                        {entry.outcome}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      {formatDateTime(entry.respondedAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-secondary">
                      {entry.reason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Reassign Modal */}
      <Modal
        open={reassignModal.open}
        onClose={() =>
          !reassignModal.submitting &&
          setReassignModal((prev) => ({ ...prev, open: false }))
        }
        title="Reassign Delivery Personnel"
        description={`Order ${d.deliveryReference} (${Number(
          d.totalRequestedBaseEggs || 0
        ).toLocaleString()} eggs). Fresh inventory availability check & reservation will execute atomically.`}
        footer={
          <>
            <Button
              variant="outline"
              disabled={reassignModal.submitting}
              onClick={() =>
                setReassignModal((prev) => ({ ...prev, open: false }))
              }
            >
              Cancel
            </Button>
            <Button
              loading={reassignModal.submitting}
              onClick={handleConfirmReassign}
            >
              Confirm Reassignment
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {reassignModal.error && (
            <Alert variant="error">{reassignModal.error}</Alert>
          )}
          {reassignModal.loadingDrivers ? (
            <div className="flex items-center gap-2 py-4 text-sm text-ink-secondary">
              <Spinner size="sm" />
              <span>Loading available personnel...</span>
            </div>
          ) : (
            <Select
              label="Available Delivery Personnel"
              required
              placeholder="Choose available driver..."
              options={reassignModal.drivers.map((drv) => ({
                value: drv.id,
                label: `${drv.fullName} (${drv.phone})`,
              }))}
              value={reassignModal.deliveryPersonnelId}
              onChange={(e) =>
                setReassignModal((prev) => ({
                  ...prev,
                  deliveryPersonnelId: e.target.value,
                }))
              }
            />
          )}
          <Textarea
            label="Delivery Instructions"
            value={reassignModal.deliveryInstructions}
            onChange={(e) =>
              setReassignModal((prev) => ({
                ...prev,
                deliveryInstructions: e.target.value,
              }))
            }
          />
          <Textarea
            label="Admin Notes"
            value={reassignModal.adminNotes}
            onChange={(e) =>
              setReassignModal((prev) => ({
                ...prev,
                adminNotes: e.target.value,
              }))
            }
          />
        </div>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={cancelModal.open}
        onClose={() =>
          !cancelModal.submitting &&
          setCancelModal((prev) => ({ ...prev, open: false }))
        }
        title="Cancel Pre-Dispatch Delivery"
        description={`Cancelling ${d.deliveryReference} immediately releases any reserved warehouse inventory and frees any currently assigned personnel.`}
        footer={
          <>
            <Button
              variant="outline"
              disabled={cancelModal.submitting}
              onClick={() =>
                setCancelModal((prev) => ({ ...prev, open: false }))
              }
            >
              Keep Delivery
            </Button>
            <Button
              variant="danger"
              loading={cancelModal.submitting}
              onClick={handleConfirmCancel}
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {cancelModal.error && (
            <Alert variant="error">{cancelModal.error}</Alert>
          )}
          <Textarea
            label="Mandatory Cancellation Reason"
            required
            placeholder="Explain why this delivery is being cancelled..."
            value={cancelModal.reason}
            onChange={(e) =>
              setCancelModal((prev) => ({ ...prev, reason: e.target.value }))
            }
          />
        </div>
      </Modal>

      <DispatchConfirmModal
        delivery={d}
        open={dispatchModalOpen}
        onClose={() => setDispatchModalOpen(false)}
        onSuccess={(updated) => {
          setDispatchModalOpen(false);
          setState((prev) => ({
            ...prev,
            loading: false,
            delivery: updated,
            error: null,
          }));
          setFeedback({
            variant: "success",
            message: `Warehouse dispatch confirmed for ${updated.deliveryReference}. Reserved inventory has been deducted.`,
          });
        }}
      />

      <ReconciliationReviewModals
        deliveryId={d.id}
        deliveryReference={d.deliveryReference}
        reconciliation={state.reconciliation}
        mode={reviewModalMode}
        onClose={() => setReviewModalMode(null)}
        onSuccess={(result, actionMode) => {
          setReviewModalMode(null);
          setFeedback({
            variant: actionMode === "reject" ? "warning" : "success",
            message:
              actionMode === "approve"
                ? `Reconciliation approved for ${d.deliveryReference}. Delivery status is now RECONCILED.`
                : actionMode === "return"
                ? `Reconciliation returned for correction to ${d.assignedDeliveryPersonnel?.fullName}.`
                : `Reconciliation rejected for ${d.deliveryReference}.`,
          });
          void loadDelivery();
        }}
      />

      <PaymentEvidencePreviewModal
        payment={evidencePayment}
        open={Boolean(evidencePayment)}
        onClose={() => setEvidencePayment(null)}
      />

      <PaymentVerifyModals
        payment={verifyTarget?.payment || null}
        mode={verifyTarget?.mode || null}
        onClose={() => setVerifyTarget(null)}
        onSuccess={(result, mode) => {
          setVerifyTarget(null);
          setFeedback({
            variant: mode === "verify" ? "success" : "warning",
            message:
              mode === "verify"
                ? `Payment ${formatPaiseToInr(
                    result?.payment?.amountPaise
                  )} marked VERIFIED.`
                : `Payment ${formatPaiseToInr(
                    result?.payment?.amountPaise
                  )} marked REJECTED.`,
          });
          void loadDelivery();
        }}
      />

      <WarehouseInspectionModals
        deliveryId={d.id}
        deliveryReference={d.deliveryReference}
        warehouseReturn={state.returnOverview?.warehouseReturn || null}
        mode={inspectModalMode}
        onClose={() => setInspectModalMode(null)}
        onSuccess={(_res, mode) => {
          setInspectModalMode(null);
          setFeedback({
            variant: mode === "inspect" ? "success" : "warning",
            message:
              mode === "inspect"
                ? "Warehouse return confirmed and inventory updated."
                : "Warehouse return sent back to driver for correction.",
          });
          void loadDelivery();
        }}
      />

      <DeliveryClosureModal
        open={closureModalOpen}
        delivery={d}
        closureEligibility={state.returnOverview?.eligibility?.closure || null}
        onClose={() => setClosureModalOpen(false)}
        onSuccess={() => {
          setClosureModalOpen(false);
          setFeedback({
            variant: "success",
            message: `Delivery ${d.deliveryReference} closed and marked COMPLETED.`,
          });
          void loadDelivery();
        }}
      />
    </div>
  );
}
