import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
  Select,
  Table,
  TablePagination,
} from "../ui/index.js";
import { reportService } from "../../services/reportService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  DELIVERY_PAYMENT_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  formatIstDateTime,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
  getReconciliationStatusTone,
  getReturnStatusTone,
  RECONCILIATION_STATUS_OPTIONS,
  RETURN_STATUS_OPTIONS,
} from "../../utils/deliveryStatus.js";
import { ReportFilterBar } from "./ReportFilterBar.jsx";

const DISCREPANCY_TYPE_OPTIONS = [
  { value: "ALL", label: "All Approved & Return Records" },
  { value: "ANY_DISCREPANCY", label: "Any Loss / Discrepancy Only" },
  { value: "DAMAGED", label: "Damaged Eggs (> 0)" },
  { value: "SHORTAGE", label: "Shortages / Missing (> 0)" },
  { value: "SURPLUS", label: "Authorized Surplus (> 0)" },
];

const MOVEMENT_CATEGORY_OPTIONS = [
  { value: "ALL", label: "All Movements" },
  { value: "STOCK_MUTATING", label: "Stock-Changing Movements Only" },
  { value: "WRITE_OFF", label: "Zero-Delta Write-Offs Only" },
];

const MOVEMENT_TYPE_OPTIONS = [
  { value: "", label: "All Movement Types" },
  { value: "OPENING_STOCK", label: "OPENING_STOCK" },
  { value: "STOCK_IN", label: "STOCK_IN" },
  { value: "STOCK_ADJUSTMENT", label: "STOCK_ADJUSTMENT" },
  { value: "STOCK_RESERVED", label: "STOCK_RESERVED" },
  { value: "STOCK_RELEASED", label: "STOCK_RELEASED" },
  { value: "STOCK_DISPATCHED", label: "STOCK_DISPATCHED" },
  { value: "RETURN_IN", label: "RETURN_IN" },
  { value: "RETURN_DAMAGE_WRITE_OFF", label: "RETURN_DAMAGE_WRITE_OFF" },
  { value: "RETURN_SHORTAGE_WRITE_OFF", label: "RETURN_SHORTAGE_WRITE_OFF" },
];

function SortSelect({ value, sortOrder, options, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select
        label="Sort By"
        options={options}
        value={value}
        onChange={(e) => onChange({ sortBy: e.target.value, page: 1 })}
      />
      <Select
        label="Order"
        options={[
          { value: "desc", label: "Descending" },
          { value: "asc", label: "Ascending" },
        ]}
        value={sortOrder}
        onChange={(e) => onChange({ sortOrder: e.target.value, page: 1 })}
      />
    </div>
  );
}

export function DeliveriesReportSection({
  filterOptions,
  exportingFormat,
  onExport,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    shopId: "",
    deliveryPersonnelId: "",
    deliveryStatus: "",
    reconciliationStatus: "",
    returnStatus: "",
    paymentStatus: "",
    search: "",
    sortBy: "createdAt",
    sortOrder: "desc",
    page: 1,
    limit: 15,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((p) => ({ ...p, loading: !waitingCustom, error: null }));
      return next;
    });
  };

  useEffect(() => {
    if (
      filters.datePreset === "CUSTOM" &&
      (!filters.startDate || !filters.endDate)
    ) {
      return;
    }
    let active = true;
    reportService
      .getDeliveriesReport(filters)
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            data: res,
            pagination: res.pagination,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (active) setState((p) => ({ ...p, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={state.data?.dateRange}
        exportType="deliveries"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Shop"
              options={[
                { value: "", label: "All Shops" },
                ...(filterOptions?.shops || []).map((s) => ({
                  value: s.id,
                  label: s.shopName,
                })),
              ]}
              value={filters.shopId}
              onChange={(e) => updateFilters({ shopId: e.target.value, page: 1 })}
            />
            <Select
              label="Delivery Personnel"
              options={[
                { value: "", label: "All Drivers" },
                ...(filterOptions?.drivers || []).map((u) => ({
                  value: u.id,
                  label: u.fullName,
                })),
              ]}
              value={filters.deliveryPersonnelId}
              onChange={(e) =>
                updateFilters({ deliveryPersonnelId: e.target.value, page: 1 })
              }
            />
            <Select
              label="Delivery Status"
              options={DELIVERY_STATUS_OPTIONS}
              value={filters.deliveryStatus}
              onChange={(e) =>
                updateFilters({ deliveryStatus: e.target.value, page: 1 })
              }
            />
            <Select
              label="Reconciliation Status"
              options={RECONCILIATION_STATUS_OPTIONS}
              value={filters.reconciliationStatus}
              onChange={(e) =>
                updateFilters({ reconciliationStatus: e.target.value, page: 1 })
              }
            />
            <Select
              label="Return Status"
              options={RETURN_STATUS_OPTIONS}
              value={filters.returnStatus}
              onChange={(e) =>
                updateFilters({ returnStatus: e.target.value, page: 1 })
              }
            />
            <Select
              label="Payment Status"
              options={[
                { value: "", label: "All Payment Statuses" },
                ...DELIVERY_PAYMENT_STATUS_OPTIONS,
              ]}
              value={filters.paymentStatus}
              onChange={(e) =>
                updateFilters({ paymentStatus: e.target.value, page: 1 })
              }
            />
            <SortSelect
              value={filters.sortBy}
              sortOrder={filters.sortOrder}
              options={[
                { value: "createdAt", label: "Created Date" },
                { value: "dispatchedAt", label: "Dispatch Date" },
                { value: "completedAt", label: "Completion Date" },
                { value: "deliveryReference", label: "Delivery Ref" },
                { value: "totalAmountDuePaise", label: "Billable Amount" },
                { value: "outstandingPaise", label: "Outstanding Balance" },
              ]}
              onChange={updateFilters}
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ search: searchInput.trim(), page: 1 });
              }}
            >
              <Input
                label="Search Ref / Shop"
                placeholder="DEL-..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                Go
              </Button>
            </form>
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {state.data?.summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Matched Shops</p>
              <p className="text-lg font-semibold tabular-nums">
                {state.data.summary.totalShops.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Approved Eggs</p>
              <p className="text-lg font-semibold tabular-nums">
                {state.data.summary.totalDeliveredEggs.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Total Billable</p>
              <p className="text-lg font-semibold tabular-nums">
                {formatPaiseToInr(state.data.summary.totalBillablePaise)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Verified Paid</p>
              <p className="text-lg font-semibold tabular-nums text-status-success">
                {formatPaiseToInr(state.data.summary.totalVerifiedPaidPaise)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Total Outstanding</p>
              <p className="text-lg font-semibold tabular-nums text-status-error">
                {formatPaiseToInr(state.data.summary.totalOutstandingPaise)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Table
        columns={[
          {
            key: "deliveryReference",
            header: "Delivery & Dates",
            render: (r) => (
              <div className="space-y-0.5 text-xs">
                <Link
                  to={`/admin/deliveries/${r.deliveryId}`}
                  className="text-sm font-semibold text-ink-primary hover:underline"
                >
                  {r.deliveryReference}
                </Link>
                <p className="text-ink-secondary">
                  Created: {formatIstDateTime(r.createdAt)}
                </p>
                {r.dispatchedAt && (
                  <p className="text-ink-secondary">
                    Dispatched: {formatIstDateTime(r.dispatchedAt)}
                  </p>
                )}
                {r.completedAt && (
                  <p className="text-ink-secondary">
                    Completed: {formatIstDateTime(r.completedAt)}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "shopName",
            header: "Shop & Driver",
            render: (r) => (
              <div className="text-xs">
                <p className="font-medium text-ink-primary">{r.shopName}</p>
                <p className="text-ink-secondary">{r.driverName}</p>
              </div>
            ),
          },
          {
            key: "statuses",
            header: "Lifecycle States",
            render: (r) => (
              <div className="flex flex-wrap gap-1">
                <Badge tone={getDeliveryStatusTone(r.deliveryStatus)}>
                  {r.deliveryStatus}
                </Badge>
                <Badge tone={getReconciliationStatusTone(r.reconciliationStatus)}>
                  REC: {r.reconciliationStatus}
                </Badge>
                <Badge tone={getReturnStatusTone(r.returnStatus)}>
                  RET: {r.returnStatus}
                </Badge>
                <Badge tone={getDeliveryPaymentStatusTone(r.paymentStatus)}>
                  PAY: {r.paymentStatus}
                </Badge>
              </div>
            ),
          },
          {
            key: "quantities",
            header: "Quantities (Eggs)",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums space-y-0.5">
                <p>
                  Disp: <strong>{r.dispatchedEggs}</strong> · Deliv:{" "}
                  <strong>{r.deliveredEggs}</strong>
                </p>
                <p className="text-ink-secondary">
                  Undel: {r.undeliveredEggs} · Dmg: {r.damagedEggs} · Sound Ret:{" "}
                  {r.confirmedReturnedSoundEggs} · Miss: {r.finalMissingEggs}
                </p>
              </div>
            ),
          },
          {
            key: "financials",
            header: "Financials (INR)",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums space-y-0.5">
                <p>
                  Due: <strong>{formatPaiseToInr(r.billablePaise)}</strong>
                </p>
                <p className="text-status-success">
                  Paid: {formatPaiseToInr(r.verifiedPaidPaise)}
                </p>
                <p className="text-status-error">
                  Bal: {formatPaiseToInr(r.outstandingPaise)}
                </p>
              </div>
            ),
          },
        ]}
        rows={state.data?.rows || []}
        keyField="deliveryId"
        loading={state.loading}
        error={state.error}
        emptyTitle="No deliveries found"
        emptyDescription="No deliveries match the active date range and filters."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(page) => updateFilters({ page })}
      />
    </div>
  );
}

export function InventoryAndMovementsSection({
  filterOptions,
  exportingFormat,
  onExport,
}) {
  const [subTab, setSubTab] = useState("stock");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    eggType: "",
    isActive: "all",
    lowStockOnly: "false",
    inventoryItemId: "",
    movementCategory: "ALL",
    movementType: "",
    search: "",
    sortBy: "itemName",
    sortOrder: "asc",
    page: 1,
    limit: 20,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((p) => ({ ...p, loading: !waitingCustom, error: null }));
      return next;
    });
  };

  useEffect(() => {
    if (
      filters.datePreset === "CUSTOM" &&
      (!filters.startDate || !filters.endDate)
    ) {
      return;
    }
    let active = true;
    const req =
      subTab === "stock"
        ? reportService.getInventoryReport({
            datePreset: filters.datePreset,
            startDate: filters.startDate,
            endDate: filters.endDate,
            eggType: filters.eggType,
            isActive: filters.isActive,
            lowStockOnly: filters.lowStockOnly,
            search: filters.search,
            sortBy:
              filters.sortBy === "createdAt" ? "itemName" : filters.sortBy,
            sortOrder: filters.sortOrder,
            page: filters.page,
            limit: filters.limit,
          })
        : reportService.getInventoryMovementsReport({
            datePreset: filters.datePreset,
            startDate: filters.startDate,
            endDate: filters.endDate,
            inventoryItemId: filters.inventoryItemId,
            movementType: filters.movementType,
            movementCategory: filters.movementCategory,
            search: filters.search,
            sortBy: "createdAt",
            sortOrder: "desc",
            page: filters.page,
            limit: filters.limit,
          });

    req
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            data: res,
            pagination: res.pagination,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (active) setState((p) => ({ ...p, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [subTab, filters]);

  const d = state.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={subTab === "stock" ? "secondary" : "outline"}
          onClick={() => {
            setSearchInput("");
            setState((p) => ({ ...p, loading: true, data: null, error: null }));
            setFilters((p) => ({ ...p, search: "", page: 1 }));
            setSubTab("stock");
          }}
        >
          Current Stock &amp; Egg Types
        </Button>
        <Button
          size="sm"
          variant={subTab === "movements" ? "secondary" : "outline"}
          onClick={() => {
            setSearchInput("");
            setState((p) => ({ ...p, loading: true, data: null, error: null }));
            setFilters((p) => ({ ...p, search: "", page: 1 }));
            setSubTab("movements");
          }}
        >
          Inventory Movement Audit
        </Button>
      </div>

      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={d?.dateRange}
        exportType={subTab === "stock" ? "inventory" : "inventory-movements"}
        exportingFormat={exportingFormat}
        onExport={(type, fmt) =>
          onExport(
            type,
            fmt,
            subTab === "stock"
              ? {
                  datePreset: filters.datePreset,
                  startDate: filters.startDate,
                  endDate: filters.endDate,
                  eggType: filters.eggType,
                  isActive: filters.isActive,
                  lowStockOnly: filters.lowStockOnly,
                  search: filters.search,
                }
              : {
                  datePreset: filters.datePreset,
                  startDate: filters.startDate,
                  endDate: filters.endDate,
                  inventoryItemId: filters.inventoryItemId,
                  movementType: filters.movementType,
                  movementCategory: filters.movementCategory,
                  search: filters.search,
                }
          )
        }
        extraControls={
          subTab === "stock" ? (
            <>
              <Select
                label="Egg Type"
                options={[
                  { value: "", label: "All Egg Types" },
                  ...(filterOptions?.eggTypes || []).map((t) => ({
                    value: t,
                    label: t,
                  })),
                ]}
                value={filters.eggType}
                onChange={(e) =>
                  updateFilters({ eggType: e.target.value, page: 1 })
                }
              />
              <Select
                label="Product Active State"
                options={[
                  { value: "all", label: "All Products" },
                  { value: "true", label: "Active Only" },
                  { value: "false", label: "Inactive Only" },
                ]}
                value={filters.isActive}
                onChange={(e) =>
                  updateFilters({ isActive: e.target.value, page: 1 })
                }
              />
              <Select
                label="Low Stock Filter"
                options={[
                  { value: "false", label: "All Stock Levels" },
                  { value: "true", label: "At / Below Min Stock Only" },
                ]}
                value={filters.lowStockOnly}
                onChange={(e) =>
                  updateFilters({ lowStockOnly: e.target.value, page: 1 })
                }
              />
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateFilters({ search: searchInput.trim(), page: 1 });
                }}
              >
                <Input
                  label="Search Product"
                  placeholder="White Eggs..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <Button type="submit" variant="outline" size="sm">
                  Go
                </Button>
              </form>
            </>
          ) : (
            <>
              <Select
                label="Ledger Category"
                options={MOVEMENT_CATEGORY_OPTIONS}
                value={filters.movementCategory}
                onChange={(e) =>
                  updateFilters({
                    movementCategory: e.target.value,
                    movementType: "",
                    page: 1,
                  })
                }
              />
              <Select
                label="Movement Type"
                options={MOVEMENT_TYPE_OPTIONS}
                value={filters.movementType}
                onChange={(e) =>
                  updateFilters({ movementType: e.target.value, page: 1 })
                }
              />
              <Select
                label="Product"
                options={[
                  { value: "", label: "All Products" },
                  ...(filterOptions?.products || []).map((p) => ({
                    value: p.id,
                    label: p.itemName,
                  })),
                ]}
                value={filters.inventoryItemId}
                onChange={(e) =>
                  updateFilters({ inventoryItemId: e.target.value, page: 1 })
                }
              />
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateFilters({ search: searchInput.trim(), page: 1 });
                }}
              >
                <Input
                  label="Search Delivery / Key / Reason"
                  placeholder="DEL-... or op key"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <Button type="submit" variant="outline" size="sm">
                  Go
                </Button>
              </form>
            </>
          )
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {subTab === "stock" && d && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-ink-secondary">Total Stock (Eggs)</p>
                <p className="text-xl font-semibold tabular-nums">
                  {d.stockTotals.totalBaseEggs.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-ink-muted">
                  {d.stockTotals.productCount} products
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-ink-secondary">Available Stock</p>
                <p className="text-xl font-semibold tabular-nums text-status-success">
                  {d.stockTotals.availableBaseEggs.toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-ink-secondary">Reserved Stock</p>
                <p className="text-xl font-semibold tabular-nums text-status-warning">
                  {d.stockTotals.reservedBaseEggs.toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-ink-secondary">Low-Stock SKUs</p>
                <p className="text-xl font-semibold tabular-nums text-status-error">
                  {d.stockTotals.lowStockCount}
                </p>
              </CardContent>
            </Card>
          </div>

          <Table
            columns={[
              {
                key: "itemName",
                header: "Product",
                render: (r) => (
                  <div>
                    <Link
                      to={`/admin/inventory/${r.id}`}
                      className="font-semibold text-ink-primary hover:underline"
                    >
                      {r.itemName}
                    </Link>
                    <p className="text-xs text-ink-secondary">
                      {r.eggType}
                      {r.grade ? ` · ${r.grade}` : ""} · 1 tray ={" "}
                      {r.packagingConfig?.eggsPerTray} eggs
                    </p>
                  </div>
                ),
              },
              {
                key: "totalBaseEggs",
                header: "Total Eggs",
                align: "right",
                render: (r) => r.totalBaseEggs.toLocaleString("en-IN"),
              },
              {
                key: "availableBaseEggs",
                header: "Available (Eggs / Trays)",
                align: "right",
                render: (r) =>
                  `${r.availableBaseEggs.toLocaleString("en-IN")} (${
                    r.availableEquivalent?.fullTrays ?? 0
                  } trays)`,
              },
              {
                key: "reservedBaseEggs",
                header: "Reserved",
                align: "right",
                render: (r) => r.reservedBaseEggs.toLocaleString("en-IN"),
              },
              {
                key: "pricePerEggPaise",
                header: "Catalog Price",
                align: "right",
                render: (r) => formatPaiseToInr(r.pricePerEggPaise),
              },
              {
                key: "status",
                header: "Status",
                render: (r) => (
                  <div className="flex gap-1">
                    <Badge tone={r.isActive ? "success" : "neutral"}>
                      {r.isActive ? "ACTIVE" : "INACTIVE"}
                    </Badge>
                    {r.isLowStock && <Badge tone="warning">LOW</Badge>}
                  </div>
                ),
              },
            ]}
            rows={d.rows || []}
            keyField="id"
            loading={state.loading}
            emptyTitle="No products found"
            emptyDescription="Adjust egg type or search filters."
          />

          <Card>
            <CardHeader>
              <CardTitle>Stock Breakdown by Egg Type</CardTitle>
              <CardDescription>
                Current base egg totals grouped by egg type across matching products
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table
                columns={[
                  { key: "eggType", header: "Egg Type" },
                  { key: "productCount", header: "SKUs", align: "right" },
                  {
                    key: "totalBaseEggs",
                    header: "Total Eggs",
                    align: "right",
                    render: (r) => r.totalBaseEggs.toLocaleString("en-IN"),
                  },
                  {
                    key: "availableBaseEggs",
                    header: "Available Eggs",
                    align: "right",
                    render: (r) => r.availableBaseEggs.toLocaleString("en-IN"),
                  },
                  {
                    key: "reservedBaseEggs",
                    header: "Reserved Eggs",
                    align: "right",
                    render: (r) => r.reservedBaseEggs.toLocaleString("en-IN"),
                  },
                ]}
                rows={d.byEggType || []}
                keyField="eggType"
                emptyTitle="No egg types found"
                emptyDescription="No inventory items match the selected filters."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Period Movement Summary (Zero-Delta Write-Offs Separated)</CardTitle>
              <CardDescription>
                Reservations shift stock between Available and Reserved; Write-Offs keep 0 stock delta.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table
                columns={[
                  { key: "movementType", header: "Movement Type" },
                  {
                    key: "category",
                    header: "Ledger Class",
                    render: (r) => (
                      <Badge
                        tone={r.category === "WRITE_OFF" ? "warning" : "success"}
                      >
                        {r.category}
                      </Badge>
                    ),
                  },
                  {
                    key: "eventCount",
                    header: "Events",
                    align: "right",
                  },
                  {
                    key: "totalBaseDelta",
                    header: "Net Balance Delta",
                    align: "right",
                    render: (r) =>
                      r.category === "WRITE_OFF"
                        ? "0 (Write-Off)"
                        : r.totalBaseDelta > 0
                        ? `+${r.totalBaseDelta.toLocaleString("en-IN")}`
                        : r.totalBaseDelta.toLocaleString("en-IN"),
                  },
                  {
                    key: "totalAffectedEggs",
                    header: "Affected Eggs",
                    align: "right",
                    render: (r) => r.totalAffectedEggs.toLocaleString("en-IN"),
                  },
                ]}
                rows={d.movementSummary || []}
                keyField="movementType"
                emptyTitle="No movements in period"
                emptyDescription="No inventory ledger movements recorded inside the selected window."
              />
            </CardContent>
          </Card>
        </>
      )}

      {subTab === "movements" && d && (
        <>
          <Alert variant="info">
            Showing {d.summary?.stockMutatingCount || 0} stock-changing movements and{" "}
            {d.summary?.writeOffCount || 0} zero-delta write-off audit entries. Write-off rows never reduce inventory balances a second time.
          </Alert>

          <Table
            columns={[
              {
                key: "createdAt",
                header: "Timestamp (IST)",
                render: (r) => formatIstDateTime(r.createdAt),
              },
              {
                key: "itemName",
                header: "Product",
                render: (r) => (
                  <div className="text-xs">
                    <p className="font-medium text-ink-primary">{r.itemName}</p>
                    <p className="text-ink-secondary">{r.eggType}</p>
                  </div>
                ),
              },
              {
                key: "movementType",
                header: "Type & Category",
                render: (r) => (
                  <div className="flex flex-wrap gap-1">
                    <Badge
                      tone={r.isZeroDeltaWriteOff ? "warning" : "neutral"}
                    >
                      {r.movementType}
                    </Badge>
                    <Badge tone={r.isZeroDeltaWriteOff ? "warning" : "success"}>
                      {r.isZeroDeltaWriteOff ? "0-Delta Write-Off" : "Stock Change"}
                    </Badge>
                  </div>
                ),
              },
              {
                key: "delta",
                header: "Delta / Affected",
                align: "right",
                render: (r) => (
                  <div className="text-xs tabular-nums">
                    <p className="font-semibold">
                      {r.isZeroDeltaWriteOff
                        ? `0 delta (${r.affectedBaseEggs} eggs logged)`
                        : `${r.baseQuantityDelta > 0 ? "+" : ""}${r.baseQuantityDelta} eggs`}
                    </p>
                    <p className="text-ink-secondary">
                      {r.previousBaseQuantity} → {r.newBaseQuantity}
                    </p>
                  </div>
                ),
              },
              {
                key: "context",
                header: "Actor / Delivery / Reason",
                render: (r) => (
                  <div className="text-xs space-y-0.5 max-w-xs">
                    <p className="font-medium text-ink-primary">
                      {r.actorName}{" "}
                      {r.deliveryReference ? `· ${r.deliveryReference}` : ""}
                    </p>
                    <p className="text-ink-secondary break-words">{r.reason}</p>
                    {r.operationKey && (
                      <p className="text-[11px] font-mono text-ink-muted truncate">
                        {r.operationKey}
                      </p>
                    )}
                  </div>
                ),
              },
            ]}
            rows={d.rows || []}
            keyField="movementId"
            loading={state.loading}
            emptyTitle="No movement entries"
            emptyDescription="No inventory movements matched your query."
          />
        </>
      )}

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(page) => updateFilters({ page })}
      />
    </div>
  );
}

export function ReturnsDiscrepancySection({
  filterOptions,
  exportingFormat,
  onExport,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    shopId: "",
    deliveryPersonnelId: "",
    inventoryItemId: "",
    eggType: "",
    returnStatus: "",
    discrepancyType: "ALL",
    search: "",
    sortBy: "reconciledAt",
    sortOrder: "desc",
    page: 1,
    limit: 15,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((p) => ({ ...p, loading: !waitingCustom, error: null }));
      return next;
    });
  };

  useEffect(() => {
    if (
      filters.datePreset === "CUSTOM" &&
      (!filters.startDate || !filters.endDate)
    ) {
      return;
    }
    let active = true;
    reportService
      .getReturnsDiscrepancyReport(filters)
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            data: res,
            pagination: res.pagination,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (active) setState((p) => ({ ...p, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const s = state.data?.summary;

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={state.data?.dateRange}
        exportType="returns"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Discrepancy Filter"
              options={DISCREPANCY_TYPE_OPTIONS}
              value={filters.discrepancyType}
              onChange={(e) =>
                updateFilters({ discrepancyType: e.target.value, page: 1 })
              }
            />
            <Select
              label="Return Status"
              options={RETURN_STATUS_OPTIONS}
              value={filters.returnStatus}
              onChange={(e) =>
                updateFilters({ returnStatus: e.target.value, page: 1 })
              }
            />
            <Select
              label="Shop"
              options={[
                { value: "", label: "All Shops" },
                ...(filterOptions?.shops || []).map((sh) => ({
                  value: sh.id,
                  label: sh.shopName,
                })),
              ]}
              value={filters.shopId}
              onChange={(e) =>
                updateFilters({ shopId: e.target.value, page: 1 })
              }
            />
            <Select
              label="Delivery Personnel"
              options={[
                { value: "", label: "All Personnel" },
                ...(filterOptions?.drivers || []).map((u) => ({
                  value: u.id,
                  label: u.fullName,
                })),
              ]}
              value={filters.deliveryPersonnelId}
              onChange={(e) =>
                updateFilters({ deliveryPersonnelId: e.target.value, page: 1 })
              }
            />
            <Select
              label="Egg Type"
              options={[
                { value: "", label: "All Egg Types" },
                ...(filterOptions?.eggTypes || []).map((t) => ({
                  value: t,
                  label: t,
                })),
              ]}
              value={filters.eggType}
              onChange={(e) =>
                updateFilters({ eggType: e.target.value, page: 1 })
              }
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ search: searchInput.trim(), page: 1 });
              }}
            >
              <Input
                label="Search Delivery / Shop"
                placeholder="DEL-..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                Go
              </Button>
            </form>
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {s && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Sound Returned (+)</p>
              <p className="text-lg font-semibold tabular-nums text-status-success">
                {s.totalSoundReturned.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Shop Damaged</p>
              <p className="text-lg font-semibold tabular-nums text-status-warning">
                {s.totalShopDamaged.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Dock Damaged</p>
              <p className="text-lg font-semibold tabular-nums text-status-warning">
                {s.totalWarehouseDamaged.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Driver Shortage</p>
              <p className="text-lg font-semibold tabular-nums">
                {s.totalDriverShortage.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Dock Shortage</p>
              <p className="text-lg font-semibold tabular-nums text-status-error">
                {s.totalWarehouseShortage.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Auth. Surplus (+)</p>
              <p className="text-lg font-semibold tabular-nums text-status-info">
                +{s.totalAuthorizedSurplus.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-[11px] text-ink-secondary">Final Missing</p>
              <p className="text-lg font-semibold tabular-nums text-status-error">
                {s.totalFinalMissing.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Table
        columns={[
          {
            key: "deliveryReference",
            header: "Delivery & Parties",
            render: (r) => (
              <div className="text-xs">
                <Link
                  to={`/admin/deliveries/${r.deliveryId}`}
                  className="text-sm font-semibold text-ink-primary hover:underline"
                >
                  {r.deliveryReference}
                </Link>
                <p className="text-ink-secondary">
                  {r.shopName} · {r.driverName}
                </p>
              </div>
            ),
          },
          {
            key: "returnStatus",
            header: "Return & Variance",
            render: (r) => (
              <div className="flex flex-wrap gap-1">
                <Badge tone={getReturnStatusTone(r.returnStatus)}>
                  {r.returnStatus}
                </Badge>
                {r.authorizedSurplusEggs > 0 && (
                  <Badge tone="info">Surplus +{r.authorizedSurplusEggs}</Badge>
                )}
              </div>
            ),
          },
          {
            key: "damaged",
            header: "Damaged (Shop / Dock)",
            align: "right",
            render: (r) => (
              <span className="tabular-nums text-xs">
                {r.shopDamagedEggs} / {r.warehouseDamagedEggs}
              </span>
            ),
          },
          {
            key: "shortages",
            header: "Shortages (Drv / Dock / Final)",
            align: "right",
            render: (r) => (
              <span className="tabular-nums text-xs">
                {r.driverShortageEggs} / {r.warehouseShortageEggs} /{" "}
                <strong className="text-status-error">{r.finalMissingEggs}</strong>
              </span>
            ),
          },
          {
            key: "acceptedSoundEggs",
            header: "Sound Returned (+)",
            align: "right",
            render: (r) => (
              <span className="font-semibold tabular-nums text-status-success">
                {r.acceptedSoundEggs.toLocaleString("en-IN")}
              </span>
            ),
          },
        ]}
        rows={state.data?.rows || []}
        keyField="deliveryId"
        loading={state.loading}
        emptyTitle="No return or loss records"
        emptyDescription="No approved deliveries matched the discrepancy filters."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(page) => updateFilters({ page })}
      />
    </div>
  );
}

export function ShopPerformanceSection({ exportingFormat, onExport }) {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    status: "ALL",
    outstandingOnly: "false",
    search: "",
    sortBy: "totalBillablePaise",
    sortOrder: "desc",
    page: 1,
    limit: 15,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((p) => ({ ...p, loading: !waitingCustom, error: null }));
      return next;
    });
  };

  useEffect(() => {
    if (
      filters.datePreset === "CUSTOM" &&
      (!filters.startDate || !filters.endDate)
    ) {
      return;
    }
    let active = true;
    reportService
      .getShopPerformanceReport(filters)
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            data: res,
            pagination: res.pagination,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (active) setState((p) => ({ ...p, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={state.data?.dateRange}
        exportType="shops"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Shop Status"
              options={[
                { value: "ALL", label: "All (Active & Historical)" },
                { value: "ACTIVE", label: "Active Only" },
                { value: "INACTIVE", label: "Inactive Only" },
              ]}
              value={filters.status}
              onChange={(e) => updateFilters({ status: e.target.value, page: 1 })}
            />
            <Select
              label="Receivables Filter"
              options={[
                { value: "false", label: "All Shops" },
                { value: "true", label: "With Outstanding > ₹0 Only" },
              ]}
              value={filters.outstandingOnly}
              onChange={(e) =>
                updateFilters({ outstandingOnly: e.target.value, page: 1 })
              }
            />
            <SortSelect
              value={filters.sortBy}
              sortOrder={filters.sortOrder}
              options={[
                { value: "totalBillablePaise", label: "Billable Amount" },
                { value: "outstandingPaise", label: "Outstanding" },
                { value: "totalDeliveredEggs", label: "Delivered Eggs" },
                { value: "totalDeliveries", label: "Deliveries Count" },
                { value: "shopName", label: "Shop Name" },
              ]}
              onChange={updateFilters}
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ search: searchInput.trim(), page: 1 });
              }}
            >
              <Input
                label="Search Shop / City"
                placeholder="Sri Murugan..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                Go
              </Button>
            </form>
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {state.data?.summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Matched Shops</p>
              <p className="text-lg font-semibold tabular-nums">
                {state.data.summary.totalShops.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Approved Eggs</p>
              <p className="text-lg font-semibold tabular-nums">
                {state.data.summary.totalDeliveredEggs.toLocaleString("en-IN")}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Total Billable</p>
              <p className="text-lg font-semibold tabular-nums">
                {formatPaiseToInr(state.data.summary.totalBillablePaise)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Verified Paid</p>
              <p className="text-lg font-semibold tabular-nums text-status-success">
                {formatPaiseToInr(state.data.summary.totalVerifiedPaidPaise)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3.5">
              <p className="text-xs text-ink-secondary">Total Outstanding</p>
              <p className="text-lg font-semibold tabular-nums text-status-error">
                {formatPaiseToInr(state.data.summary.totalOutstandingPaise)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Table
        columns={[
          {
            key: "shopName",
            header: "Shop & Status",
            render: (r) => (
              <div className="text-xs">
                <p className="text-sm font-semibold text-ink-primary">
                  {r.shopName}
                </p>
                <p className="text-ink-secondary">
                  {r.city || "—"} ·{" "}
                  <Badge
                    tone={
                      r.status === "ACTIVE"
                        ? "success"
                        : r.status === "HISTORICAL"
                        ? "warning"
                        : "neutral"
                    }
                  >
                    {r.status}
                  </Badge>
                </p>
              </div>
            ),
          },
          {
            key: "deliveries",
            header: "Deliveries / Eggs",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums">
                <p>
                  {r.completedDeliveries}/{r.totalDeliveries} completed
                </p>
                <p className="text-ink-secondary">
                  {r.totalDeliveredEggs.toLocaleString("en-IN")} eggs
                </p>
              </div>
            ),
          },
          {
            key: "financials",
            header: "Billed / Verified / Outstanding",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums">
                <p>Due: {formatPaiseToInr(r.totalBillablePaise)}</p>
                <p className="text-status-success">
                  Paid: {formatPaiseToInr(r.totalVerifiedPaidPaise)}
                </p>
                <p className="font-semibold text-status-error">
                  Bal: {formatPaiseToInr(r.outstandingPaise)}
                </p>
              </div>
            ),
          },
          {
            key: "creditClosureCount",
            header: "Credit & Losses",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums text-ink-secondary">
                <p>Credit Closures: {r.creditClosureCount}</p>
                <p>
                  Damaged: {r.shopDamagedEggs + r.warehouseDamagedEggs} · Ret:{" "}
                  {r.returnedSoundEggs}
                </p>
              </div>
            ),
          },
          {
            key: "lastDeliveryDate",
            header: "Last Delivery (IST)",
            render: (r) => formatIstDateTime(r.lastDeliveryDate),
          },
        ]}
        rows={state.data?.rows || []}
        keyField="shopId"
        loading={state.loading}
        emptyTitle="No shop performance records"
        emptyDescription="No shops matched your filter settings."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(page) => updateFilters({ page })}
      />
    </div>
  );
}

export function PersonnelPerformanceSection({
  filterOptions,
  exportingFormat,
  onExport,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    deliveryPersonnelId: "",
    accountStatus: "ALL",
    search: "",
    sortBy: "totalAssigned",
    sortOrder: "desc",
    page: 1,
    limit: 15,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const updateFilters = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((p) => ({ ...p, loading: !waitingCustom, error: null }));
      return next;
    });
  };

  useEffect(() => {
    if (
      filters.datePreset === "CUSTOM" &&
      (!filters.startDate || !filters.endDate)
    ) {
      return;
    }
    let active = true;
    reportService
      .getPersonnelPerformanceReport(filters)
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            data: res,
            pagination: res.pagination,
            error: null,
          });
        }
      })
      .catch((error) => {
        if (active) setState((p) => ({ ...p, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={state.data?.dateRange}
        exportType="delivery-personnel"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Delivery Personnel"
              options={[
                { value: "", label: "All Personnel" },
                ...(filterOptions?.drivers || []).map((u) => ({
                  value: u.id,
                  label: u.fullName,
                })),
              ]}
              value={filters.deliveryPersonnelId}
              onChange={(e) =>
                updateFilters({ deliveryPersonnelId: e.target.value, page: 1 })
              }
            />
            <Select
              label="Account Status"
              options={[
                { value: "ALL", label: "All Account Statuses" },
                { value: "ACTIVE", label: "ACTIVE" },
                { value: "PENDING_APPROVAL", label: "PENDING_APPROVAL" },
                { value: "SUSPENDED", label: "SUSPENDED" },
                { value: "REJECTED", label: "REJECTED" },
              ]}
              value={filters.accountStatus}
              onChange={(e) =>
                updateFilters({ accountStatus: e.target.value, page: 1 })
              }
            />
            <SortSelect
              value={filters.sortBy}
              sortOrder={filters.sortOrder}
              options={[
                { value: "totalAssigned", label: "Assigned Deliveries" },
                { value: "completedDeliveries", label: "Completed Deliveries" },
                { value: "totalDispatchedEggs", label: "Dispatched Eggs" },
                { value: "totalDeliveredEggs", label: "Delivered Eggs" },
                { value: "fullName", label: "Personnel Name" },
              ]}
              onChange={updateFilters}
            />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ search: searchInput.trim(), page: 1 });
              }}
            >
              <Input
                label="Search Name / Phone"
                placeholder="Karthik..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                Go
              </Button>
            </form>
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      <Alert variant="info">
        {state.data?.methodologyNote ||
          "Operational quantities distinguish driver-declared figures from warehouse-confirmed counts without fault attribution or rankings."}
      </Alert>

      <Table
        columns={[
          {
            key: "fullName",
            header: "Personnel",
            render: (r) => (
              <div className="text-xs">
                <p className="text-sm font-semibold text-ink-primary">
                  {r.fullName}
                </p>
                <p className="text-ink-secondary">
                  {r.phone} · <Badge tone="neutral">{r.accountStatus}</Badge>
                </p>
              </div>
            ),
          },
          {
            key: "cycles",
            header: "Assignment Cycles",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums">
                <p>
                  Assigned: <strong>{r.totalAssigned}</strong> (Comp:{" "}
                  {r.completedDeliveries})
                </p>
                <p className="text-ink-secondary">
                  Accepted: {r.acceptedCycles} · Rejected: {r.rejectedCycles} ·
                  Expired: {r.expiredCycles}
                </p>
              </div>
            ),
          },
          {
            key: "eggs",
            header: "Operational Eggs",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums">
                <p>
                  Disp: <strong>{r.totalDispatchedEggs}</strong> · Deliv:{" "}
                  <strong>{r.totalDeliveredEggs}</strong>
                </p>
                <p className="text-ink-secondary">
                  Sound Ret: {r.totalReturnedSoundEggs} · Reported Dmg:{" "}
                  {r.shopDamagedEggsReported} · Dock Dmg: {r.warehouseDamagedEggs}
                </p>
              </div>
            ),
          },
          {
            key: "variance",
            header: "Shortages / Discrepancies",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums text-ink-secondary">
                <p>
                  Drv Short: {r.driverShortageEggs} · Dock Short:{" "}
                  {r.warehouseShortageEggs}
                </p>
                <p>
                  Surplus (+): {r.authorizedSurplusEggs} · Final Missing:{" "}
                  <strong>{r.finalMissingEggs}</strong>
                </p>
              </div>
            ),
          },
          {
            key: "timings",
            header: "Timings (Valid Samples)",
            align: "right",
            render: (r) => (
              <div className="text-xs tabular-nums text-ink-secondary">
                <p>
                  Avg Completion:{" "}
                  <strong>
                    {r.avgCompletionMinutes !== null
                      ? `${r.avgCompletionMinutes}m`
                      : "—"}
                  </strong>{" "}
                  ({r.completionSampleCount} ok
                  {r.completionExcludedCount > 0
                    ? `, ${r.completionExcludedCount} excl.`
                    : ""}
                  )
                </p>
                <p>
                  Rec Delay:{" "}
                  <strong>
                    {r.avgReconciliationDelayMinutes !== null
                      ? `${r.avgReconciliationDelayMinutes}m`
                      : "—"}
                  </strong>{" "}
                  ({r.reconciliationSampleCount} ok
                  {r.reconciliationExcludedCount > 0
                    ? `, ${r.reconciliationExcludedCount} excl.`
                    : ""}
                  )
                </p>
              </div>
            ),
          },
        ]}
        rows={state.data?.rows || []}
        keyField="personnelId"
        loading={state.loading}
        emptyTitle="No personnel records"
        emptyDescription="No delivery personnel matched your filters."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(page) => updateFilters({ page })}
      />
    </div>
  );
}
