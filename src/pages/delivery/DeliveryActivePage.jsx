import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  ExternalLink,
  IndianRupee,
  MapPin,
  Navigation,
  PackageCheck,
  RefreshCw,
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
  EmptyState,
  Spinner,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatUnitQuantity,
  getDeliveryStatusTone,
} from "../../utils/deliveryStatus.js";

const ACTIVE_STATUSES = [
  "ASSIGNED",
  "ACCEPTED",
  "DISPATCHED",
  "IN_TRANSIT",
  "REACHED_SHOP",
  "RECONCILED",
];

export function DeliveryActivePage() {
  const [state, setState] = useState({
    loading: true,
    delivery: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalMode, setModalMode] = useState(null);

  const loadActiveDelivery = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await deliveryService.listMyDeliveries({ limit: 20 });
      const current =
        (res.deliveries || []).find((d) =>
          ACTIVE_STATUSES.includes(d.deliveryStatus)
        ) || null;
      setState({ loading: false, delivery: current, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadActiveDelivery();
  }, [loadActiveDelivery]);

  const handleActionComplete = async (updated, outcome, errMessage) => {
    setModalMode(null);
    if (outcome === "started") {
      setFeedback({
        variant: "success",
        message: "Journey started! Delivery is now IN_TRANSIT.",
      });
    } else if (outcome === "reached-shop") {
      setFeedback({
        variant: "success",
        message: "Arrival marked as REACHED_SHOP.",
      });
    } else if (outcome === "accepted") {
      setFeedback({
        variant: "success",
        message: "Assignment accepted. Awaiting warehouse dispatch.",
      });
    } else if (outcome === "rejected" || outcome === "expired") {
      setFeedback({
        variant: "info",
        message: errMessage || "Delivery is no longer active.",
      });
    }

    if (updated && ACTIVE_STATUSES.includes(updated.deliveryStatus)) {
      setState({ loading: false, delivery: updated, error: null });
    } else {
      await loadActiveDelivery();
    }
  };

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading active delivery" />
      </div>
    );
  }

  if (state.error) {
    return (
      <Alert
        variant="error"
        action={
          <Button size="sm" variant="outline" onClick={loadActiveDelivery}>
            Retry
          </Button>
        }
      >
        {state.error.message || "Unable to load active delivery."}
      </Alert>
    );
  }

  if (!state.delivery) {
    return (
      <div className="space-y-4">
        {feedback && (
          <Alert variant={feedback.variant}>{feedback.message}</Alert>
        )}
        <EmptyState
          icon={PackageCheck}
          title="No active delivery right now"
          description="You do not have an accepted or in-progress delivery at this moment."
          action={
            <Link to={ROUTES.DELIVERY_ASSIGNMENTS}>
              <Button variant="outline">View My Deliveries</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const d = state.delivery;
  const mapsUrl = buildGoogleMapsUrl(d.shopSnapshot);
  const canStart = d.deliveryStatus === "DISPATCHED";
  const canReachShop = d.deliveryStatus === "IN_TRANSIT";
  const isPending = d.assignmentStatus === "PENDING_ACCEPTANCE";
  const canRespond = isPending && !d.isAssignmentOverdue;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-ink-primary">
          Active Delivery
        </h1>
        <Button
          size="sm"
          variant="outline"
          className="min-h-10"
          onClick={loadActiveDelivery}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>{d.deliveryReference}</CardTitle>
            <Badge tone={getDeliveryStatusTone(d.deliveryStatus)}>
              {d.deliveryStatus}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3 text-sm">
          <div>
            <p className="font-semibold text-ink-primary">
              {d.shopSnapshot?.shopName}
            </p>
            <p className="text-xs text-ink-secondary">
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
          </div>

          <div className="space-y-1 text-xs text-ink-secondary">
            {(d.items || []).map((item) => (
              <p key={item.inventoryItem}>
                • {item.itemNameSnapshot}:{" "}
                <strong className="text-ink-primary">
                  {formatUnitQuantity(
                    item.requestedQuantity,
                    item.requestedUnit
                  )}
                </strong>
              </p>
            ))}
          </div>

          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-line-strong bg-surface-subtle px-4 py-2 text-sm font-medium text-ink-primary hover:bg-surface-muted"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open Shop in Google Maps</span>
            </a>
          )}

          {d.deliveryStatus === "ACCEPTED" && (
            <Alert variant="info">
              Waiting for warehouse dispatch confirmation. Accepted at{" "}
              {formatDateTime(d.acceptedAt)}.
            </Alert>
          )}

          {canRespond && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="lg"
                className="min-h-12 flex-1"
                onClick={() => setModalMode("accept")}
              >
                Accept Assignment
              </Button>
              <Button
                size="lg"
                variant="danger"
                className="min-h-12 flex-1"
                onClick={() => setModalMode("reject")}
              >
                Reject
              </Button>
            </div>
          )}

          {canStart && (
            <Button
              size="lg"
              fullWidth
              className="min-h-12"
              onClick={() => setModalMode("start")}
            >
              <Navigation className="h-5 w-5" />
              <span>Start Journey</span>
            </Button>
          )}

          {canReachShop && (
            <Button
              size="lg"
              fullWidth
              className="min-h-12"
              onClick={() => setModalMode("reached-shop")}
            >
              <MapPin className="h-5 w-5" />
              <span>Reached Shop</span>
            </Button>
          )}

          {(d.deliveryStatus === "REACHED_SHOP" ||
            d.deliveryStatus === "RECONCILED") && (
            <Link to={`/delivery/deliveries/${d.id}/reconciliation`} className="block">
              <Button size="lg" fullWidth className="min-h-12">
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
              <Link
                to={`/delivery/deliveries/${d.id}/return`}
                className="block"
              >
                <Button size="lg" variant="secondary" fullWidth className="min-h-12">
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

          {d.deliveryStatus === "RECONCILED" && (
            <Link to={`/delivery/payment/${d.id}`} className="block">
              <Button size="lg" variant="outline" fullWidth className="min-h-12">
                <IndianRupee className="h-5 w-5" />
                <span>Payments &amp; Balance</span>
              </Button>
            </Link>
          )}

          <Link to={`/delivery/deliveries/${d.id}`} className="block">
            <Button size="lg" variant="outline" fullWidth className="min-h-11">
              View Full Delivery Details
            </Button>
          </Link>
        </CardContent>
      </Card>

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
