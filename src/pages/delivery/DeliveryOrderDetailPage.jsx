import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardCheck,
  Clock,
  ExternalLink,
  IndianRupee,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
} from "lucide-react";
import { AssignmentActionModals } from "../../components/delivery/AssignmentActionModals.jsx";
import { DeliveryTimelineCard } from "../../components/delivery/DeliveryTimelineCard.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatUnitQuantity,
  getAssignmentStatusTone,
  getDeliveryStatusTone,
  getReconciliationStatusTone,
  getReservationStatusTone,
} from "../../utils/deliveryStatus.js";

export function DeliveryOrderDetailPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    delivery: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalMode, setModalMode] = useState(null);

  const loadDelivery = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const delivery = await deliveryService.getDeliveryById(id);
      setState({ loading: false, delivery, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    void loadDelivery();
  }, [loadDelivery]);

  const handleActionComplete = async (updated, outcome, errMessage) => {
    setModalMode(null);
    if (updated) {
      setState({ loading: false, delivery: updated, error: null });
    } else {
      await loadDelivery();
    }

    if (outcome === "accepted") {
      setFeedback({
        variant: "success",
        message: "Assignment accepted. Wait for warehouse dispatch confirmation before starting the journey.",
      });
    } else if (outcome === "rejected") {
      setFeedback({
        variant: "info",
        message:
          "Assignment rejected and reserved inventory was immediately released.",
      });
    } else if (outcome === "started") {
      setFeedback({
        variant: "success",
        message: "Journey started! Delivery is now IN_TRANSIT towards the shop.",
      });
    } else if (outcome === "reached-shop") {
      setFeedback({
        variant: "success",
        message: "Arrival recorded! Delivery status updated to REACHED_SHOP.",
      });
    } else if (outcome === "expired") {
      setFeedback({
        variant: "warning",
        message:
          errMessage ||
          "This assignment expired before confirmation and inventory was released.",
      });
    }
  };

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading delivery assignment" />
      </div>
    );
  }

  if (state.error || !state.delivery) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.DELIVERY_ASSIGNMENTS}>
          <Button variant="outline" size="lg" className="min-h-11">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Assignments</span>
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
          {state.error?.message || "Unable to load this delivery order."}
        </Alert>
      </div>
    );
  }

  const d = state.delivery;
  const isPending = d.assignmentStatus === "PENDING_ACCEPTANCE";
  const isOverdue = isPending && d.isAssignmentOverdue;
  const canRespond = isPending && !isOverdue;
  const canStartJourney = d.deliveryStatus === "DISPATCHED";
  const canReachShop = d.deliveryStatus === "IN_TRANSIT";
  const mapsUrl = buildGoogleMapsUrl(d.shopSnapshot);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link to={ROUTES.DELIVERY_ASSIGNMENTS}>
          <Button variant="outline" size="sm" className="min-h-10">
            <ArrowLeft className="h-4 w-4" />
            <span>My Deliveries</span>
          </Button>
        </Link>
        <span className="text-xs font-medium text-ink-secondary">
          Cycle #{d.assignmentCycle}
        </span>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {isOverdue && (
        <Alert variant="warning">
          Acceptance deadline ({formatDateTime(d.assignmentExpiresAt)}) has passed. This assignment can no longer be accepted.
        </Alert>
      )}

      {d.deliveryStatus === "ACCEPTED" && (
        <Alert variant="info">
          Assignment accepted on {formatDateTime(d.acceptedAt)}. Waiting for administrator warehouse dispatch confirmation before you can start the journey.
        </Alert>
      )}

      {d.deliveryStatus === "DISPATCHED" && (
        <Alert variant="info">
          Dispatched from warehouse on {formatDateTime(d.dispatchedAt)}
          {d.dispatchedBy?.fullName ? ` by ${d.dispatchedBy.fullName}` : ""}. Tap &quot;Start Journey&quot; once you depart.
        </Alert>
      )}

      {d.deliveryStatus === "IN_TRANSIT" && (
        <Alert variant="warning">
          Journey in progress since {formatDateTime(d.startedAt)}. Tap &quot;Reached Shop&quot; once you arrive at {d.shopSnapshot?.shopName}.
        </Alert>
      )}

      {d.deliveryStatus === "REACHED_SHOP" && (
        <Alert variant="success">
          Marked as Reached Shop on {formatDateTime(d.reachedShopAt)}. Please complete quantity reconciliation below so an administrator can verify delivered, returned, and damaged quantities.
        </Alert>
      )}

      {d.deliveryStatus === "RECONCILED" && (
        <Alert variant="success">
          Quantity reconciliation approved on {formatDateTime(d.reconciledAt)}. Payment collection and warehouse closure belong to upcoming phases.
        </Alert>
      )}

      {d.rejectionReason && (
        <Alert variant="warning" title="Rejection Recorded">
          {d.rejectionReason}
        </Alert>
      )}

      {d.cancellationReason && (
        <Alert variant="error" title="Cancelled by Administrator">
          {d.cancellationReason}
        </Alert>
      )}

      {/* Summary & status */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{d.deliveryReference}</CardTitle>
              <p className="mt-1 text-xs text-ink-secondary">
                Assigned {formatDateTime(d.assignedAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={getDeliveryStatusTone(d.deliveryStatus)}>
                {d.deliveryStatus}
              </Badge>
              <Badge
                tone={getAssignmentStatusTone(
                  d.assignmentStatus,
                  isOverdue
                )}
              >
                {isOverdue ? "OVERDUE" : d.assignmentStatus}
              </Badge>
              <Badge tone={getReservationStatusTone(d.reservationStatus)}>
                {d.reservationStatus}
              </Badge>
              {(d.deliveryStatus === "REACHED_SHOP" ||
                d.deliveryStatus === "RECONCILED") && (
                <Badge tone={getReconciliationStatusTone(d.reconciliationStatus)}>
                  REC: {d.reconciliationStatus}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-2 text-xs text-ink-secondary">
          {d.assignmentExpiresAt && isPending && (
            <p className="flex items-center gap-1.5 text-ink-primary font-medium">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                Respond before {formatDateTime(d.assignmentExpiresAt)}
              </span>
            </p>
          )}
          <p>
            Total Eggs Reserved:{" "}
            <strong className="text-ink-primary">
              {Number(d.totalRequestedBaseEggs || 0).toLocaleString()} eggs
            </strong>
          </p>
        </CardContent>
      </Card>

      {/* Shop snapshot */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Destination Shop</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-2 text-sm">
          <p className="font-semibold text-ink-primary">
            {d.shopSnapshot?.shopName}
          </p>
          <p className="text-xs text-ink-secondary">
            Contact: {d.shopSnapshot?.ownerName}
          </p>
          <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {[
                d.shopSnapshot?.address,
                d.shopSnapshot?.area,
                d.shopSnapshot?.city,
                d.shopSnapshot?.state,
                d.shopSnapshot?.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {d.shopSnapshot?.phone && (
              <a
                href={`tel:${d.shopSnapshot.phone}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink-primary"
              >
                <Phone className="h-4 w-4" />
                <span>Call {d.shopSnapshot.phone}</span>
              </a>
            )}
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-ink-primary"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Open in Google Maps</span>
              </a>
            )}
          </div>
          {d.deliveryInstructions && (
            <div className="rounded-md border border-line bg-surface-subtle p-3 text-xs text-ink-secondary">
              <strong className="text-ink-primary">Instructions: </strong>
              {d.deliveryInstructions}
            </div>
          )}
          {d.dispatchNotes && (
            <div className="rounded-md border border-line bg-surface-subtle p-3 text-xs text-ink-secondary">
              <strong className="text-ink-primary">Dispatch Notes: </strong>
              {d.dispatchNotes}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Egg Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Assigned Products</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-2.5">
          {(d.items || []).map((item) => (
            <div
              key={item.inventoryItem}
              className="rounded-md border border-line bg-surface-subtle p-3 text-sm space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-ink-primary">
                  {item.itemNameSnapshot}
                </p>
                <Badge tone="neutral">
                  {formatUnitQuantity(
                    item.requestedQuantity,
                    item.requestedUnit
                  )}
                </Badge>
              </div>
              <p className="text-xs text-ink-secondary">
                {[item.eggTypeSnapshot, item.gradeSnapshot]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                · {Number(item.neededEggs).toLocaleString()} individual eggs
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Large Mobile Action Controls */}
      {canRespond && (
        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
          <Button
            size="lg"
            className="min-h-12 flex-1 text-base"
            onClick={() => setModalMode("accept")}
          >
            Accept Assignment
          </Button>
          <Button
            size="lg"
            variant="danger"
            className="min-h-12 flex-1 text-base"
            onClick={() => setModalMode("reject")}
          >
            Reject Assignment
          </Button>
        </div>
      )}

      {canStartJourney && (
        <div className="pt-2">
          <Button
            size="lg"
            fullWidth
            className="min-h-12 text-base"
            onClick={() => setModalMode("start")}
          >
            <Navigation className="h-5 w-5" />
            <span>Start Journey</span>
          </Button>
        </div>
      )}

      {canReachShop && (
        <div className="pt-2">
          <Button
            size="lg"
            fullWidth
            className="min-h-12 text-base"
            onClick={() => setModalMode("reached-shop")}
          >
            <MapPin className="h-5 w-5" />
            <span>Reached Shop</span>
          </Button>
        </div>
      )}

      {(d.deliveryStatus === "REACHED_SHOP" ||
        d.deliveryStatus === "RECONCILED" ||
        (d.deliveryStatus === "COMPLETED" && d.creditClosure?.authorized)) && (
        <div className="pt-2 space-y-2">
          {(d.deliveryStatus === "REACHED_SHOP" ||
            d.deliveryStatus === "RECONCILED") && (
            <Link to={`/delivery/deliveries/${d.id}/reconciliation`} className="block">
              <Button size="lg" fullWidth className="min-h-12 text-base">
                <ClipboardCheck className="h-5 w-5" />
                <span>
                  {d.reconciliationStatus === "NOT_SUBMITTED"
                    ? "Submit Quantity Reconciliation"
                    : d.reconciliationStatus === "RETURNED_FOR_CORRECTION"
                    ? "Fix & Resubmit Reconciliation"
                    : "View Reconciliation Status"}
                </span>
              </Button>
            </Link>
          )}
          {d.deliveryStatus === "RECONCILED" &&
            d.reconciliationStatus === "APPROVED" &&
            d.returnStatus &&
            d.returnStatus !== "NOT_REQUIRED" && (
              <Link to={`/delivery/deliveries/${d.id}/return`} className="block">
                <Button size="lg" variant="secondary" fullWidth className="min-h-12 text-base">
                  <RotateCcw className="h-5 w-5" />
                  <span>
                    {d.returnStatus === "PENDING_RETURN"
                      ? "Submit Warehouse Return"
                      : d.returnStatus === "RETURNED_FOR_CORRECTION"
                      ? "Fix & Resubmit Return"
                      : "View Warehouse Return"}
                  </span>
                </Button>
              </Link>
            )}
          {(d.deliveryStatus === "RECONCILED" ||
            (d.deliveryStatus === "COMPLETED" && d.creditClosure?.authorized)) && (
            <Link to={`/delivery/payment/${d.id}`} className="block">
              <Button size="lg" variant="outline" fullWidth className="min-h-12 text-base">
                <IndianRupee className="h-5 w-5" />
                <span>
                  {d.deliveryStatus === "COMPLETED"
                    ? "Credit Payments & Balance"
                    : "Payments & Balance"}
                </span>
              </Button>
            </Link>
          )}
        </div>
      )}

      <DeliveryTimelineCard delivery={d} />

      <AssignmentActionModals
        delivery={modalMode ? d : null}
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onSuccess={handleActionComplete}
      />
    </div>
  );
}
