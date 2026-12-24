import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Clock,
  ExternalLink,
  History,
  IndianRupee,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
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
  EmptyState,
  Spinner,
  TablePagination,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  buildGoogleMapsUrl,
  formatDateTime,
  formatUnitQuantity,
  getAssignmentStatusTone,
  getDeliveryStatusTone,
} from "../../utils/deliveryStatus.js";

const FILTER_TABS = [
  { value: "", label: "All", type: "all" },
  { value: "ASSIGNED", label: "Pending Accept", type: "delivery" },
  { value: "ACCEPTED", label: "Awaiting Dispatch", type: "delivery" },
  { value: "DISPATCHED", label: "Dispatched", type: "delivery" },
  { value: "IN_TRANSIT", label: "In Transit", type: "delivery" },
  { value: "REACHED_SHOP", label: "Reached Shop", type: "delivery" },
  { value: "RECONCILED", label: "Reconciled", type: "delivery" },
  { value: "COMPLETED", label: "Completed", type: "delivery" },
  { value: "REJECTED", label: "Rejected", type: "assignment" },
  { value: "EXPIRED", label: "Expired", type: "assignment" },
];

export function DeliveryAssignmentsPage() {
  const [activeTab, setActiveTab] = useState(FILTER_TABS[0]);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalState, setModalState] = useState({
    delivery: null,
    mode: null,
  });

  const loadAssignments = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const params = { page, limit: 15 };
      if (activeTab.type === "delivery") {
        params.deliveryStatus = activeTab.value;
      } else if (activeTab.type === "assignment") {
        params.assignmentStatus = activeTab.value;
      }
      const result = await deliveryService.listMyDeliveries(params);
      setState({
        loading: false,
        rows: result.deliveries,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [activeTab, page]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const handleActionComplete = async (updated, outcome, errMessage) => {
    setModalState({ delivery: null, mode: null });
    if (outcome === "accepted") {
      setFeedback({
        variant: "success",
        message: `Delivery ${updated.deliveryReference} accepted. Awaiting warehouse dispatch confirmation.`,
      });
    } else if (outcome === "rejected") {
      setFeedback({
        variant: "info",
        message: `Delivery ${updated.deliveryReference} rejected and stock reservation released.`,
      });
    } else if (outcome === "started") {
      setFeedback({
        variant: "success",
        message: `Journey started for ${updated.deliveryReference}. Status is now IN_TRANSIT.`,
      });
    } else if (outcome === "reached-shop") {
      setFeedback({
        variant: "success",
        message: `Arrival recorded for ${updated.deliveryReference}. Status is now REACHED_SHOP.`,
      });
    } else if (outcome === "expired") {
      setFeedback({
        variant: "warning",
        message:
          errMessage ||
          "Assignment acceptance window expired and reserved inventory was released.",
      });
    }
    await loadAssignments();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink-primary">
            My Deliveries
          </h1>
          <p className="text-sm text-ink-secondary">
            Manage pending assignments and track warehouse dispatch, transit, and shop arrival.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to={ROUTES.DELIVERY_HISTORY}>
            <Button variant="outline" size="sm" className="min-h-10">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">Completed</span>
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="min-h-10"
            onClick={loadAssignments}
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {/* Mobile scrollable filter pills */}
      <div
        role="tablist"
        aria-label="Filter deliveries by status"
        className="flex flex-wrap gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const active = activeTab.value === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={
                active
                  ? "min-h-10 rounded-md border border-brand-primary bg-brand-primary px-3.5 py-2 text-xs font-semibold text-brand-primary-fg cursor-pointer"
                  : "min-h-10 rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {state.loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <Spinner label="Loading your assignments" />
        </div>
      ) : state.error ? (
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadAssignments}>
              Retry
            </Button>
          }
        >
          {state.error.message || "Unable to load your assignments."}
        </Alert>
      ) : state.rows.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No deliveries found"
          description={
            activeTab.value
              ? "No deliveries match the selected status filter."
              : "You currently have no assigned deliveries."
          }
        />
      ) : (
        <div className="space-y-3">
          {state.rows.map((delivery) => {
            const isPending =
              delivery.assignmentStatus === "PENDING_ACCEPTANCE";
            const isOverdue = delivery.isAssignmentOverdue && isPending;
            const canAcceptReject = isPending && !isOverdue;
            const canStartJourney = delivery.deliveryStatus === "DISPATCHED";
            const canReachShop = delivery.deliveryStatus === "IN_TRANSIT";
            const mapsUrl = buildGoogleMapsUrl(delivery.shopSnapshot);

            return (
              <Card key={delivery.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/delivery/deliveries/${delivery.id}`}
                        className="text-base font-semibold text-ink-primary hover:underline"
                      >
                        {delivery.deliveryReference}
                      </Link>
                      <p className="text-xs text-ink-secondary">
                        Assigned {formatDateTime(delivery.assignedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={getDeliveryStatusTone(delivery.deliveryStatus)}>
                        {delivery.deliveryStatus}
                      </Badge>
                      <Badge
                        tone={getAssignmentStatusTone(
                          delivery.assignmentStatus,
                          isOverdue
                        )}
                      >
                        {isOverdue ? "EXPIRED (OVERDUE)" : delivery.assignmentStatus}
                      </Badge>
                    </div>
                  </div>

                  <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-1.5 text-sm">
                    <p className="font-semibold text-ink-primary">
                      {delivery.shopSnapshot?.shopName}
                    </p>
                    <p className="flex items-start gap-1.5 text-xs text-ink-secondary">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {[
                          delivery.shopSnapshot?.address,
                          delivery.shopSnapshot?.area,
                          delivery.shopSnapshot?.city,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </p>
                    {delivery.shopSnapshot?.phone && (
                      <a
                        href={`tel:${delivery.shopSnapshot.phone}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-primary underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{delivery.shopSnapshot.phone}</span>
                      </a>
                    )}
                  </div>

                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-ink-primary">
                      Items ({Number(delivery.totalRequestedBaseEggs || 0).toLocaleString()} eggs total):
                    </p>
                    <ul className="space-y-0.5 text-ink-secondary">
                      {(delivery.items || []).map((item) => (
                        <li key={item.inventoryItem}>
                          • {item.itemNameSnapshot}:{" "}
                          <strong>
                            {formatUnitQuantity(
                              item.requestedQuantity,
                              item.requestedUnit
                            )}
                          </strong>{" "}
                          ({Number(item.neededEggs).toLocaleString()} eggs)
                        </li>
                      ))}
                    </ul>
                  </div>

                  {delivery.deliveryInstructions && (
                    <div className="rounded-md border border-line px-3 py-2 text-xs text-ink-secondary">
                      <strong className="text-ink-primary">Instructions: </strong>
                      {delivery.deliveryInstructions}
                    </div>
                  )}

                  {isPending && delivery.assignmentExpiresAt && (
                    <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {isOverdue
                          ? `Acceptance deadline passed at ${formatDateTime(
                              delivery.assignmentExpiresAt
                            )}`
                          : `Respond before ${formatDateTime(
                              delivery.assignmentExpiresAt
                            )}`}
                      </span>
                    </div>
                  )}

                  {isOverdue && (
                    <Alert variant="warning">
                      Acceptance deadline has passed. Refresh or tap details to clear overdue assignment.
                    </Alert>
                  )}

                  {delivery.deliveryStatus === "ACCEPTED" && (
                    <Alert variant="info">
                      Accepted — awaiting warehouse dispatch confirmation before journey can start.
                    </Alert>
                  )}

                  {delivery.deliveryStatus === "DISPATCHED" && (
                    <Alert variant="info">
                      Dispatched on {formatDateTime(delivery.dispatchedAt)}. Tap &quot;Start Journey&quot; when leaving the warehouse.
                    </Alert>
                  )}

                  {delivery.deliveryStatus === "IN_TRANSIT" && (
                    <Alert variant="warning">
                      In transit since {formatDateTime(delivery.startedAt)}. Mark &quot;Reached Shop&quot; upon arrival.
                    </Alert>
                  )}

                  {delivery.deliveryStatus === "REACHED_SHOP" && (
                    <Alert variant="success">
                      Arrived at shop at {formatDateTime(delivery.reachedShopAt)}.
                      Reconciliation status: <strong>{delivery.reconciliationStatus}</strong>.
                    </Alert>
                  )}

                  {delivery.deliveryStatus === "RECONCILED" && (
                    <Alert variant="success">
                      Reconciliation approved on {formatDateTime(delivery.reconciledAt)}.
                    </Alert>
                  )}

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
                    {canAcceptReject && (
                      <>
                        <Button
                          size="lg"
                          className="min-h-11 flex-1"
                          onClick={() =>
                            setModalState({ delivery, mode: "accept" })
                          }
                        >
                          Accept Assignment
                        </Button>
                        <Button
                          size="lg"
                          variant="outline"
                          className="min-h-11 flex-1"
                          onClick={() =>
                            setModalState({ delivery, mode: "reject" })
                          }
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {canStartJourney && (
                      <Button
                        size="lg"
                        className="min-h-11 flex-1"
                        onClick={() =>
                          setModalState({ delivery, mode: "start" })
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
                          setModalState({ delivery, mode: "reached-shop" })
                        }
                      >
                        <MapPin className="h-4 w-4" />
                        <span>Reached Shop</span>
                      </Button>
                    )}
                    {(delivery.deliveryStatus === "REACHED_SHOP" ||
                      delivery.deliveryStatus === "RECONCILED") && (
                      <Link
                        to={`/delivery/deliveries/${delivery.id}/reconciliation`}
                        className="flex-1"
                      >
                        <Button size="lg" fullWidth className="min-h-11">
                          <ClipboardCheck className="h-4 w-4" />
                          <span>
                            {delivery.reconciliationStatus === "NOT_SUBMITTED"
                              ? "Submit Reconciliation"
                              : delivery.reconciliationStatus ===
                                "RETURNED_FOR_CORRECTION"
                              ? "Fix Reconciliation"
                              : "View Reconciliation"}
                          </span>
                        </Button>
                      </Link>
                    )}
                    {delivery.deliveryStatus === "RECONCILED" &&
                      delivery.reconciliationStatus === "APPROVED" &&
                      delivery.returnStatus &&
                      delivery.returnStatus !== "NOT_REQUIRED" && (
                        <Link
                          to={`/delivery/deliveries/${delivery.id}/return`}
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
                              {delivery.returnStatus === "PENDING_RETURN"
                                ? "Submit Return"
                                : delivery.returnStatus ===
                                  "RETURNED_FOR_CORRECTION"
                                ? "Fix Return"
                                : "View Return"}
                            </span>
                          </Button>
                        </Link>
                      )}
                    {(delivery.deliveryStatus === "RECONCILED" ||
                      (delivery.deliveryStatus === "COMPLETED" &&
                        delivery.creditClosure?.authorized)) && (
                      <Link
                        to={`/delivery/payment/${delivery.id}`}
                        className="flex-1"
                      >
                        <Button
                          size="lg"
                          variant="outline"
                          fullWidth
                          className="min-h-11"
                        >
                          <IndianRupee className="h-4 w-4" />
                          <span>
                            {delivery.deliveryStatus === "COMPLETED"
                              ? "Credit Payments"
                              : "Payments"}
                          </span>
                        </Button>
                      </Link>
                    )}
                    {mapsUrl &&
                      ["ACCEPTED", "DISPATCHED", "IN_TRANSIT"].includes(
                        delivery.deliveryStatus
                      ) && (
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
                    <Link
                      to={`/delivery/deliveries/${delivery.id}`}
                      className={
                        canAcceptReject || canStartJourney || canReachShop
                          ? "sm:w-auto"
                          : "w-full sm:w-auto"
                      }
                    >
                      <Button
                        size="lg"
                        variant={
                          canAcceptReject || canStartJourney || canReachShop
                            ? "ghost"
                            : "outline"
                        }
                        fullWidth
                        className="min-h-11"
                      >
                        View Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={setPage}
      />

      <AssignmentActionModals
        delivery={modalState.delivery}
        mode={modalState.mode}
        onClose={() => setModalState({ delivery: null, mode: null })}
        onSuccess={handleActionComplete}
      />
    </div>
  );
}
