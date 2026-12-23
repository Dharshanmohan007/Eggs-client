import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import {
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
import { deliveryService } from "../../services/deliveryService.js";
import {
  formatDateTime,
  getReconciliationStatusTone,
  RECONCILIATION_STATUS_OPTIONS,
} from "../../utils/deliveryStatus.js";

export function ReconciliationsListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    pendingReview: "true",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const loadReconciliations = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await deliveryService.listReconciliations({
        search: filters.search || undefined,
        status: filters.pendingReview ? undefined : filters.status || undefined,
        pendingReview: filters.pendingReview || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.reconciliations,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filters.search, filters.status, filters.pendingReview, filters.page]);

  useEffect(() => {
    void loadReconciliations();
  }, [loadReconciliations]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const columns = [
    {
      key: "deliveryReference",
      header: "Delivery Ref",
      render: (row) => {
        const delId =
          typeof row.delivery === "string" ? row.delivery : row.delivery?.id;
        return (
          <div>
            <Link
              to={`/admin/deliveries/${delId}`}
              className="font-semibold text-ink-primary hover:underline"
            >
              {row.deliveryReference}
            </Link>
            <p className="text-xs text-ink-secondary">
              Attempt #{row.submissionCount} · {formatDateTime(row.submittedAt)}
            </p>
          </div>
        );
      },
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
            {row.shopSnapshot?.city || ""}
          </p>
        </div>
      ),
    },
    {
      key: "driver",
      header: "Delivery Personnel",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">
            {row.assignedDeliveryPersonnel?.fullName || "—"}
          </p>
          <p className="text-xs text-ink-secondary">
            {row.assignedDeliveryPersonnel?.phone || ""}
          </p>
        </div>
      ),
    },
    {
      key: "quantities",
      header: "Quantities (INDIVIDUAL_EGGS)",
      render: (row) => (
        <div className="text-xs space-y-0.5">
          <p className="font-medium text-ink-primary">
            Delivered: {Number(row.totals?.deliveredEggs || 0).toLocaleString()} /{" "}
            {Number(row.totals?.dispatchedEggs || 0).toLocaleString()}
          </p>
          <p className="text-ink-secondary">
            Pending Return:{" "}
            {Number(row.totals?.pendingWarehouseReturnEggs || 0).toLocaleString()}{" "}
            · Damaged:{" "}
            {Number(row.totals?.pendingDamageWriteOffEggs || 0).toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={getReconciliationStatusTone(row.status)}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => {
        const delId =
          typeof row.delivery === "string" ? row.delivery : row.delivery?.id;
        return (
          <Link to={`/admin/deliveries/${delId}`}>
            <Button size="sm" variant="outline">
              Inspect & Review
            </Button>
          </Link>
        );
      },
    },
  ];

  const tabs = [
    { label: "Pending Review", pendingReview: "true", status: "" },
    {
      label: "Returned for Correction",
      pendingReview: "",
      status: "RETURNED_FOR_CORRECTION",
    },
    { label: "Approved", pendingReview: "", status: "APPROVED" },
    { label: "Rejected", pendingReview: "", status: "REJECTED" },
    { label: "All", pendingReview: "", status: "" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Delivered Quantity & Reconciliation Review"
        description="Review submitted delivered, undelivered (pending return), and damaged quantities before Phase 7 payments and Phase 8 closure."
        actions={
          <Link to="/admin/deliveries?deliveryStatus=REACHED_SHOP">
            <Button variant="outline">
              <ClipboardList className="h-4 w-4" />
              <span>View Reached-Shop Deliveries</span>
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive =
            filters.pendingReview === tab.pendingReview &&
            filters.status === tab.status;
          return (
            <Button
              key={tab.label}
              size="sm"
              variant={isActive ? "primary" : "outline"}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  pendingReview: tab.pendingReview,
                  status: tab.status,
                  page: 1,
                }))
              }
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
            className="grid gap-3 md:grid-cols-4"
          >
            <Input
              placeholder="Search delivery ref, shop, city..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select
              options={RECONCILIATION_STATUS_OPTIONS}
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value,
                  pendingReview: "",
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(filters.search || filters.status || filters.pendingReview !== "true") && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      search: "",
                      status: "",
                      pendingReview: "true",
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
        onRetry={loadReconciliations}
        emptyTitle="No delivery reconciliations found"
        emptyDescription="Submitted quantity reconciliations will appear here for administrator verification."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />
    </div>
  );
}
