import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Plus, Truck } from "lucide-react";
import { DispatchConfirmModal } from "../../components/delivery/DispatchConfirmModal.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  PageHeader,
  Select,
  Table,
  TablePagination,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import {
  ASSIGNMENT_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  formatDateTime,
  getAssignmentStatusTone,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
  getReconciliationStatusTone,
  getReservationStatusTone,
  getReturnStatusTone,
} from "../../utils/deliveryStatus.js";

export function DeliveriesListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    deliveryStatus: "",
    assignmentStatus: "",
    expiredOnly: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [expiringSweep, setExpiringSweep] = useState(false);
  const [dispatchTarget, setDispatchTarget] = useState(null);

  const loadDeliveries = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await deliveryService.listDeliveries({
        search: filters.search || undefined,
        deliveryStatus: filters.deliveryStatus || undefined,
        assignmentStatus: filters.assignmentStatus || undefined,
        expiredOnly: filters.expiredOnly || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.deliveries,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [
    filters.search,
    filters.deliveryStatus,
    filters.assignmentStatus,
    filters.expiredOnly,
    filters.page,
  ]);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      page: 1,
    }));
  };

  const handleProcessOverdue = async () => {
    if (expiringSweep) return;
    setExpiringSweep(true);
    setFeedback(null);
    try {
      const result = await deliveryService.expireOverdueDeliveries();
      setFeedback({
        variant: result.processedCount > 0 ? "success" : "info",
        message:
          result.processedCount > 0
            ? `Processed ${result.processedCount} overdue assignment(s) and released reserved inventory.`
            : "No overdue pending assignments required cleanup.",
      });
      await loadDeliveries();
    } catch (error) {
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to process overdue assignments.",
      });
    } finally {
      setExpiringSweep(false);
    }
  };

  const columns = [
    {
      key: "deliveryReference",
      header: "Reference",
      render: (row) => (
        <div>
          <Link
            to={`/admin/deliveries/${row.id}`}
            className="font-semibold text-ink-primary hover:underline"
          >
            {row.deliveryReference}
          </Link>
          <p className="text-xs text-ink-secondary">
            Cycle {row.assignmentCycle} · {formatDateTime(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: "shop",
      header: "Shop",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">
            {row.shopSnapshot?.shopName || "—"}
          </p>
          <p className="text-xs text-ink-secondary">
            {[row.shopSnapshot?.area, row.shopSnapshot?.city]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      ),
    },
    {
      key: "personnel",
      header: "Delivery Personnel",
      render: (row) =>
        row.assignedDeliveryPersonnel ? (
          <div>
            <p className="font-medium text-ink-primary">
              {row.assignedDeliveryPersonnel.fullName}
            </p>
            <p className="text-xs text-ink-secondary">
              {row.assignedDeliveryPersonnel.phone ||
                row.assignedDeliveryPersonnel.email}
            </p>
          </div>
        ) : (
          <span className="text-xs text-ink-muted">Unassigned</span>
        ),
    },
    {
      key: "items",
      header: "Reserved Load",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">
            {Number(row.totalRequestedBaseEggs || 0).toLocaleString()} eggs
          </p>
          <p className="text-xs text-ink-secondary">
            {(row.items || []).length} product line(s)
          </p>
        </div>
      ),
    },
    {
      key: "statuses",
      header: "Statuses",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={getDeliveryStatusTone(row.deliveryStatus)}>
            {row.deliveryStatus}
          </Badge>
          <Badge
            tone={getAssignmentStatusTone(
              row.assignmentStatus,
              row.isAssignmentOverdue
            )}
          >
            {row.isAssignmentOverdue &&
            row.assignmentStatus === "PENDING_ACCEPTANCE"
              ? "OVERDUE"
              : row.assignmentStatus}
          </Badge>
          <Badge tone={getReservationStatusTone(row.reservationStatus)}>
            {row.reservationStatus}
          </Badge>
          {(row.deliveryStatus === "REACHED_SHOP" ||
            row.deliveryStatus === "RECONCILED" ||
            row.deliveryStatus === "COMPLETED") && (
            <Badge tone={getReconciliationStatusTone(row.reconciliationStatus)}>
              REC: {row.reconciliationStatus}
            </Badge>
          )}
          {(row.deliveryStatus === "RECONCILED" ||
            row.deliveryStatus === "COMPLETED") &&
            row.paymentStatus && (
              <Badge tone={getDeliveryPaymentStatusTone(row.paymentStatus)}>
                PAY: {row.paymentStatus}
              </Badge>
            )}
          {(row.deliveryStatus === "RECONCILED" ||
            row.deliveryStatus === "COMPLETED") &&
            row.returnStatus && (
              <Badge tone={getReturnStatusTone(row.returnStatus)}>
                RET: {row.returnStatus}
              </Badge>
            )}
          {row.creditClosure?.authorized && (
            <Badge tone="warning">Credit</Badge>
          )}
          {row.legacyUnpricedClosure?.authorized && (
            <Badge tone="warning">Legacy Exception</Badge>
          )}
        </div>
      ),
    },
    {
      key: "deadline",
      header: "Acceptance Deadline",
      render: (row) => (
        <span className="text-xs text-ink-secondary">
          {row.assignmentExpiresAt ? formatDateTime(row.assignmentExpiresAt) : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => {
        const canDispatch =
          row.deliveryStatus === "ACCEPTED" &&
          row.assignmentStatus === "ACCEPTED" &&
          row.reservationStatus === "RESERVED";

        return (
          <div className="flex items-center justify-end gap-1.5">
            {canDispatch && (
              <Button
                size="sm"
                onClick={() => setDispatchTarget(row)}
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Dispatch</span>
              </Button>
            )}
            <Link to={`/admin/deliveries/${row.id}`}>
              <Button size="sm" variant="outline">
                Manage
              </Button>
            </Link>
          </div>
        );
      },
    },
  ];

  const handleQuickFilter = (deliveryStatus) => {
    setFilters((prev) => ({
      ...prev,
      deliveryStatus,
      assignmentStatus: "",
      expiredOnly: "",
      page: 1,
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Delivery Orders & Dispatch"
        description="Create deliveries, monitor driver acceptance, and confirm warehouse dispatch."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              loading={expiringSweep}
              onClick={handleProcessOverdue}
            >
              <Clock className="h-4 w-4" />
              <span>Process Overdue Expiries</span>
            </Button>
            <Link to={ROUTES.ADMIN_DELIVERIES_CREATE}>
              <Button>
                <Plus className="h-4 w-4" />
                <span>Create Delivery</span>
              </Button>
            </Link>
          </div>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {/* Quick lifecycle tabs highlighting Awaiting Dispatch */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: "", label: "All Deliveries" },
          { value: "ACCEPTED", label: "Awaiting Dispatch (Accepted)" },
          { value: "DISPATCHED", label: "Dispatched" },
          { value: "IN_TRANSIT", label: "In Transit" },
          { value: "REACHED_SHOP", label: "Reached Shop" },
          { value: "RECONCILED", label: "Reconciled" },
          { value: "ASSIGNED", label: "Pending Acceptance" },
          { value: "CANCELLED", label: "Cancelled" },
        ].map((tab) => {
          const isActive =
            filters.deliveryStatus === tab.value &&
            !filters.assignmentStatus &&
            !filters.expiredOnly;
          return (
            <Button
              key={tab.value || "all"}
              size="sm"
              variant={isActive ? "primary" : "outline"}
              onClick={() => handleQuickFilter(tab.value)}
            >
              {tab.label}
            </Button>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 md:grid-cols-5"
          >
            <Input
              placeholder="Search ref, shop, phone, city..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select
              options={DELIVERY_STATUS_OPTIONS}
              value={filters.deliveryStatus}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  deliveryStatus: e.target.value,
                  page: 1,
                }))
              }
            />
            <Select
              options={ASSIGNMENT_STATUS_OPTIONS}
              value={filters.assignmentStatus}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  assignmentStatus: e.target.value,
                  page: 1,
                }))
              }
            />
            <Select
              options={[
                { value: "", label: "All Deadlines" },
                { value: "true", label: "Expired / Overdue Only" },
              ]}
              value={filters.expiredOnly}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  expiredOnly: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Filter
              </Button>
              {(filters.search ||
                filters.deliveryStatus ||
                filters.assignmentStatus ||
                filters.expiredOnly) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      search: "",
                      deliveryStatus: "",
                      assignmentStatus: "",
                      expiredOnly: "",
                      page: 1,
                    });
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Table
        columns={columns}
        rows={state.rows}
        keyField="id"
        loading={state.loading}
        error={state.error}
        onRetry={loadDeliveries}
        emptyTitle="No deliveries created yet"
        emptyDescription="Create a delivery order to reserve warehouse stock and assign available delivery personnel."
        emptyAction={
          <Link to={ROUTES.ADMIN_DELIVERIES_CREATE}>
            <Button size="sm">Create Delivery</Button>
          </Link>
        }
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />

      <DispatchConfirmModal
        delivery={dispatchTarget}
        open={Boolean(dispatchTarget)}
        onClose={() => setDispatchTarget(null)}
        onSuccess={async (updated) => {
          setDispatchTarget(null);
          setFeedback({
            variant: "success",
            message: `Delivery ${updated.deliveryReference} dispatched from warehouse (${Number(
              updated.totalDispatchedBaseEggs || 0
            ).toLocaleString()} eggs deducted).`,
          });
          await loadDeliveries();
        }}
      />
    </div>
  );
}
