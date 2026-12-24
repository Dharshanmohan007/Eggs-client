import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw } from "lucide-react";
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
  getReturnStatusTone,
  RETURN_STATUS_OPTIONS,
} from "../../utils/deliveryStatus.js";

export function WarehouseReturnsListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    pendingInspection: "true",
    discrepancyOnly: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const loadReturns = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await deliveryService.listWarehouseReturns({
        search: filters.search || undefined,
        status: filters.pendingInspection ? undefined : filters.status || undefined,
        pendingInspection: filters.pendingInspection || undefined,
        discrepancyOnly: filters.discrepancyOnly || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.returns,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [
    filters.search,
    filters.status,
    filters.pendingInspection,
    filters.discrepancyOnly,
    filters.page,
  ]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const columns = [
    {
      key: "deliveryReference",
      header: "Delivery & Attempt",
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
              Submission #{row.submissionCount} · {formatDateTime(row.submittedAt)}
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
      header: "Return Summary (INDIVIDUAL_EGGS)",
      render: (row) => (
        <div className="text-xs space-y-0.5 tabular-nums">
          <p className="font-medium text-ink-primary">
            Declared: {Number(row.totals?.driverReturnedEggs || 0).toLocaleString()}{" "}
            / Undeliv:{" "}
            {Number(row.totals?.approvedUndeliveredEggs || 0).toLocaleString()}
          </p>
          {row.status === "CONFIRMED" ? (
            <p className="text-ink-secondary">
              Sound: {Number(row.totals?.acceptedSoundEggs || 0).toLocaleString()} ·
              Dmg: {Number(row.totals?.rejectedDamagedEggs || 0).toLocaleString()} ·
              Missing: {Number(row.totals?.finalMissingEggs || 0).toLocaleString()}
              {(row.totals?.warehouseSurplusEggs ?? 0) > 0
                ? ` · Surplus: +${Number(
                    row.totals.warehouseSurplusEggs
                  ).toLocaleString()}`
                : ""}
            </p>
          ) : (
            <p className="text-ink-secondary">
              Driver Shortage:{" "}
              {Number(row.totals?.driverShortageEggs || 0).toLocaleString()}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={getReturnStatusTone(row.status)}>{row.status}</Badge>
          {row.hasSurplus && (
            <Badge tone="info">Surplus Authorized</Badge>
          )}
          {row.hasDiscrepancy && (
            <Badge tone="warning">Discrepancy</Badge>
          )}
        </div>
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
            <Button size="sm" variant="primary">
              Inspect &amp; Close
            </Button>
          </Link>
        );
      },
    },
  ];

  const tabs = [
    {
      label: "Pending Inspection",
      pendingInspection: "true",
      discrepancyOnly: "",
      status: "",
    },
    {
      label: "Returned for Correction",
      pendingInspection: "",
      discrepancyOnly: "",
      status: "RETURNED_FOR_CORRECTION",
    },
    {
      label: "Discrepancies Only",
      pendingInspection: "",
      discrepancyOnly: "true",
      status: "",
    },
    {
      label: "Confirmed",
      pendingInspection: "",
      discrepancyOnly: "",
      status: "CONFIRMED",
    },
    {
      label: "All Returns",
      pendingInspection: "",
      discrepancyOnly: "",
      status: "",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Returns &amp; Delivery Closure"
        description="Physically inspect returned undelivered eggs, restore sellable stock, log write-offs, and close settled or credit-authorized deliveries."
        actions={
          <Link to="/admin/deliveries?deliveryStatus=RECONCILED">
            <Button variant="outline">
              <RotateCcw className="h-4 w-4" />
              <span>View Reconciled Deliveries</span>
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive =
            filters.pendingInspection === tab.pendingInspection &&
            filters.discrepancyOnly === tab.discrepancyOnly &&
            filters.status === tab.status;
          return (
            <Button
              key={tab.label}
              size="sm"
              variant={isActive ? "secondary" : "outline"}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  pendingInspection: tab.pendingInspection,
                  discrepancyOnly: tab.discrepancyOnly,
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
              options={RETURN_STATUS_OPTIONS}
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value,
                  pendingInspection: "",
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(filters.search ||
                filters.status ||
                filters.discrepancyOnly ||
                filters.pendingInspection !== "true") && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      search: "",
                      status: "",
                      pendingInspection: "true",
                      discrepancyOnly: "",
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
        onRetry={loadReturns}
        emptyTitle="No warehouse returns found"
        emptyDescription="Submitted driver return declarations awaiting dock inspection appear here."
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
