import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  ExternalLink,
  History,
  IndianRupee,
  MapPin,
  Navigation,
  PackageCheck,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { AssignmentActionModals } from "../../components/delivery/AssignmentActionModals.jsx";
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
import { authService } from "../../services/authService.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatUnitQuantity,
  getAssignmentStatusTone,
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

export function DeliveryDashboardPage() {
  const [state, setState] = useState({
    loading: true,
    profile: null,
    deliveries: [],
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalState, setModalState] = useState({ delivery: null, mode: null });

  const loadHomeData = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [profile, listRes] = await Promise.all([
        authService.getCurrentUser(),
        deliveryService.listMyDeliveries({ limit: 20 }),
      ]);
      setState({
        loading: false,
        profile,
        deliveries: listRes.deliveries || [],
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const handleActionComplete = async (updated, outcome, errMessage) => {
    setModalState({ delivery: null, mode: null });
    if (outcome === "accepted") {
      setFeedback({
        variant: "success",
        message: `Delivery ${updated.deliveryReference} accepted. Awaiting warehouse dispatch.`,
      });
    } else if (outcome === "rejected") {
      setFeedback({
        variant: "info",
        message: `Delivery ${updated.deliveryReference} rejected.`,
      });
    } else if (outcome === "started") {
      setFeedback({
        variant: "success",
        message: `Journey started for ${updated.deliveryReference}.`,
      });
    } else if (outcome === "reached-shop") {
      setFeedback({
        variant: "success",
        message: `Marked ${updated.deliveryReference} as Reached Shop.`,
      });
    } else if (outcome === "expired") {
      setFeedback({
        variant: "warning",
        message: errMessage || "Assignment acceptance deadline expired.",
      });
    }
    await loadHomeData();
  };

  if (state.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading delivery portal home" />
      </div>
    );
  }

  if (state.error) {
    return (
      <Alert
        variant="error"
        action={
          <Button size="sm" variant="outline" onClick={loadHomeData}>
            Retry
          </Button>
        }
      >
        {state.error.message || "Unable to load your delivery dashboard."}
      </Alert>
    );
  }

  const activeDelivery =
    state.deliveries.find((d) => ACTIVE_STATUSES.includes(d.deliveryStatus)) ||
    null;

  const isPending = activeDelivery?.assignmentStatus === "PENDING_ACCEPTANCE";
  const isOverdue = Boolean(isPending && activeDelivery?.isAssignmentOverdue);
  const canRespond = Boolean(isPending && !isOverdue);
  const canStart = activeDelivery?.deliveryStatus === "DISPATCHED";
  const canReachShop = activeDelivery?.deliveryStatus === "IN_TRANSIT";
  const mapsUrl = activeDelivery
    ? buildGoogleMapsUrl(activeDelivery.shopSnapshot)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink-primary">
            Welcome, {state.profile?.fullName || "Delivery Partner"}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-ink-secondary">
            <span>Availability:</span>
            <Badge
              tone={
                state.profile?.availabilityStatus === "AVAILABLE"
                  ? "success"
                  : state.profile?.availabilityStatus === "ON_DELIVERY"
                  ? "warning"
                  : "info"
              }
            >
              {state.profile?.availabilityStatus || "UNKNOWN"}
            </Badge>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="min-h-10 shrink-0"
          onClick={loadHomeData}
        >
          <RefreshCw className="h-4 w-4" />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {activeDelivery ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                  Current Active Delivery
                </p>
                <CardTitle className="mt-0.5">
                  {activeDelivery.deliveryReference}
                </CardTitle>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge
                  tone={getDeliveryStatusTone(activeDelivery.deliveryStatus)}
                >
                  {activeDelivery.deliveryStatus}
                </Badge>
                <Badge
                  tone={getAssignmentStatusTone(
                    activeDelivery.assignmentStatus,
                    isOverdue
                  )}
                >
                  {isOverdue ? "OVERDUE" : activeDelivery.assignmentStatus}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0 space-y-3 text-sm">
            <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-1">
              <p className="font-semibold text-ink-primary">
                {activeDelivery.shopSnapshot?.shopName}
              </p>
              <p className="text-xs text-ink-secondary">
                {[
                  activeDelivery.shopSnapshot?.address,
                  activeDelivery.shopSnapshot?.area,
                  activeDelivery.shopSnapshot?.city,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p className="text-xs text-ink-secondary">
                {(activeDelivery.items || [])
                  .map(
                    (i) =>
                      `${i.itemNameSnapshot}: ${formatUnitQuantity(
                        i.requestedQuantity,
                        i.requestedUnit
                      )}`
                  )
                  .join(" · ")}
              </p>
            </div>

            {activeDelivery.deliveryStatus === "ACCEPTED" && (
              <Alert variant="info">
                Waiting for warehouse dispatch confirmation before journey can start.
              </Alert>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {canRespond && (
                <>
                  <Button
                    size="lg"
                    className="min-h-11 flex-1"
                    onClick={() =>
                      setModalState({
                        delivery: activeDelivery,
                        mode: "accept",
                      })
                    }
                  >
                    Accept
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="min-h-11 flex-1"
                    onClick={() =>
                      setModalState({
                        delivery: activeDelivery,
                        mode: "reject",
                      })
                    }
                  >
                    Reject
                  </Button>
                </>
              )}
              {canStart && (
                <Button
                  size="lg"
                  className="min-h-11 flex-1"
                  onClick={() =>
                    setModalState({ delivery: activeDelivery, mode: "start" })
                  }
                >
                  <Navigation className="h-4 w-4" />
                  <span>Start Journey</span>
                </Button>
              )}
              {canReachShop && (
                <Button
                  size="lg"
                  className="min-h-11 flex-1"
                  onClick={() =>
                    setModalState({
                      delivery: activeDelivery,
                      mode: "reached-shop",
                    })
                  }
                >
                  <MapPin className="h-4 w-4" />
                  <span>Reached Shop</span>
                </Button>
              )}
              {(activeDelivery.deliveryStatus === "REACHED_SHOP" ||
                activeDelivery.deliveryStatus === "RECONCILED") && (
                <Link
                  to={`/delivery/deliveries/${activeDelivery.id}/reconciliation`}
                  className="flex-1"
                >
                  <Button size="lg" fullWidth className="min-h-11">
                    <ClipboardCheck className="h-4 w-4" />
                    <span>
                      {activeDelivery.reconciliationStatus === "NOT_SUBMITTED"
                        ? "Submit Reconciliation"
                        : activeDelivery.reconciliationStatus ===
                          "RETURNED_FOR_CORRECTION"
                        ? "Fix Reconciliation"
                        : "View Reconciliation"}
                    </span>
                  </Button>
                </Link>
              )}
              {activeDelivery.deliveryStatus === "RECONCILED" &&
                activeDelivery.reconciliationStatus === "APPROVED" &&
                activeDelivery.returnStatus &&
                activeDelivery.returnStatus !== "NOT_REQUIRED" && (
                  <Link
                    to={`/delivery/deliveries/${activeDelivery.id}/return`}
                    className="flex-1"
                  >
                    <Button
                      size="lg"
                      variant="secondary"
                      fullWidth
                      className="min-h-11"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>
                        {activeDelivery.returnStatus === "PENDING_RETURN"
                          ? "Submit Return"
                          : activeDelivery.returnStatus ===
                            "RETURNED_FOR_CORRECTION"
                          ? "Fix Return"
                          : "View Return"}
                      </span>
                    </Button>
                  </Link>
                )}
              {activeDelivery.deliveryStatus === "RECONCILED" && (
                <Link
                  to={`/delivery/payment/${activeDelivery.id}`}
                  className="flex-1"
                >
                  <Button
                    size="lg"
                    variant="outline"
                    fullWidth
                    className="min-h-11"
                  >
                    <IndianRupee className="h-4 w-4" />
                    <span>Payments</span>
                  </Button>
                </Link>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink-primary hover:bg-surface-subtle"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Google Maps</span>
                </a>
              )}
              <Link to={`/delivery/deliveries/${activeDelivery.id}`}>
                <Button
                  size="lg"
                  variant="outline"
                  fullWidth
                  className="min-h-11"
                >
                  Open Full Details
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={PackageCheck}
          title="No active delivery assigned"
          description="When an administrator assigns a delivery to you, it will appear here for acceptance and dispatch."
          action={
            <Link to={ROUTES.DELIVERY_ASSIGNMENTS}>
              <Button size="sm" variant="outline">
                View All My Deliveries
              </Button>
            </Link>
          }
        />
      )}

      {/* Recent records */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base">Recent Deliveries</CardTitle>
          <div className="flex items-center gap-3">
            <Link
              to={ROUTES.DELIVERY_HISTORY}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-primary underline"
            >
              <History className="h-3.5 w-3.5" />
              <span>Completed</span>
            </Link>
            <Link
              to={ROUTES.DELIVERY_ASSIGNMENTS}
              className="text-xs font-medium text-ink-primary underline"
            >
              View All
            </Link>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-line p-0">
          {state.deliveries.slice(0, 5).map((item) => (
            <Link
              key={item.id}
              to={`/delivery/deliveries/${item.id}`}
              className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-subtle"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">
                  {item.deliveryReference} · {item.shopSnapshot?.shopName}
                </p>
                <p className="text-xs text-ink-secondary">
                  {formatDateTime(item.createdAt)} ·{" "}
                  {Number(item.totalRequestedBaseEggs || 0).toLocaleString()}{" "}
                  eggs
                </p>
              </div>
              <Badge tone={getDeliveryStatusTone(item.deliveryStatus)}>
                {item.deliveryStatus}
              </Badge>
            </Link>
          ))}
          {state.deliveries.length === 0 && (
            <p className="px-4 py-4 text-xs text-ink-secondary">
              No delivery records yet.
            </p>
          )}
        </CardContent>
      </Card>

      <AssignmentActionModals
        delivery={modalState.delivery}
        mode={modalState.mode}
        onClose={() => setModalState({ delivery: null, mode: null })}
        onSuccess={handleActionComplete}
      />
    </div>
  );
}
