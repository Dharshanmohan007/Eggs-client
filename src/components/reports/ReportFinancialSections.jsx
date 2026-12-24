import { useEffect, useState } from "react";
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
  Spinner,
  Table,
  TablePagination,
} from "../ui/index.js";
import { reportService } from "../../services/reportService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  DELIVERY_PAYMENT_STATUS_OPTIONS,
  formatIstDateTime,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
  getPaymentVerificationTone,
  PAYMENT_METHOD_OPTIONS,
} from "../../utils/deliveryStatus.js";
import { DistributionChart, TimeSeriesChart } from "./ReportCharts.jsx";
import { ReportFilterBar } from "./ReportFilterBar.jsx";

const GRANULARITY_OPTIONS = [
  { value: "daily", label: "Daily (IST)" },
  { value: "weekly", label: "Weekly (IST)" },
  { value: "monthly", label: "Monthly (IST)" },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "", label: "All Verification Statuses" },
  { value: "VERIFIED", label: "VERIFIED" },
  { value: "PENDING_VERIFICATION", label: "PENDING_VERIFICATION" },
  { value: "REJECTED", label: "REJECTED" },
];

const CREDIT_CLOSURE_FILTER_OPTIONS = [
  { value: "ALL", label: "All Deliveries" },
  { value: "AUTHORIZED_ONLY", label: "Credit Closure Authorized Only" },
  { value: "NON_CREDIT", label: "Non-Credit Only" },
];

function SummaryStat({ label, value, subtext, tone = "default" }) {
  const toneClass =
    tone === "success"
      ? "text-status-success"
      : tone === "warning"
      ? "text-status-warning"
      : tone === "error"
      ? "text-status-error"
      : "text-ink-primary";
  return (
    <Card>
      <CardContent className="p-4 space-y-1">
        <p className="text-xs font-medium text-ink-secondary">{label}</p>
        <p className={`text-xl font-semibold tabular-nums ${toneClass}`}>
          {value}
        </p>
        {subtext && <p className="text-xs text-ink-muted">{subtext}</p>}
      </CardContent>
    </Card>
  );
}

export function SalesReportSection({ filterOptions, exportingFormat, onExport }) {
  const [saleLinePage, setSaleLinePage] = useState(1);
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    shopId: "",
    deliveryPersonnelId: "",
    inventoryItemId: "",
    eggType: "",
    granularity: "daily",
  });
  const [state, setState] = useState({ loading: true, data: null, error: null });

  const updateFilters = (patch) => {
    setSaleLinePage(1);
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      const waitingCustom =
        next.datePreset === "CUSTOM" && (!next.startDate || !next.endDate);
      setState((s) => ({
        ...s,
        loading: !waitingCustom,
        error: null,
      }));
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
      .getSalesReport(filters)
      .then((data) => {
        if (active) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, data: null, error });
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const d = state.data;

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={d?.dateRange}
        exportType="sales"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Aggregation Period"
              options={GRANULARITY_OPTIONS}
              value={filters.granularity}
              onChange={(e) => updateFilters({ granularity: e.target.value })}
            />
            <Select
              label="Shop"
              options={[
                { value: "", label: "All Shops" },
                ...(filterOptions?.shops || []).map((s) => ({
                  value: s.id,
                  label: `${s.shopName}${s.status === "INACTIVE" ? " (Inactive)" : ""}`,
                })),
              ]}
              value={filters.shopId}
              onChange={(e) => updateFilters({ shopId: e.target.value })}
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
              onChange={(e) => updateFilters({ inventoryItemId: e.target.value })}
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
              onChange={(e) => updateFilters({ eggType: e.target.value })}
            />
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {state.loading && !d ? (
        <div className="flex min-h-40 items-center justify-center">
          <Spinner label="Loading approved sales report" />
        </div>
      ) : (
        d && (
          <>
            {(d.summary?.unpricedDeliveriesCount ?? 0) > 0 && (
              <Alert variant="warning">
                {d.summary.unpricedDeliveriesCount} approved legacy delivery(s) (
                {d.summary.unpricedDeliveredEggs.toLocaleString("en-IN")} eggs) lack frozen unit prices and are excluded from INR billable totals.
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryStat
                label="Total Approved Delivered Eggs"
                value={(d.summary?.totalApprovedDeliveredEggs || 0).toLocaleString("en-IN")}
                subtext="Approved reconciliation quantities only"
              />
              <SummaryStat
                label="Total Billable Sales"
                value={formatPaiseToInr(d.summary?.totalBillablePaise || 0)}
                subtext="Calculated from frozen price snapshots"
                tone="success"
              />
              <SummaryStat
                label="Priced Approved Deliveries"
                value={String(d.summary?.pricedDeliveriesCount || 0)}
              />
              <SummaryStat
                label="Unpriced Legacy Deliveries"
                value={String(d.summary?.unpricedDeliveriesCount || 0)}
                tone={d.summary?.unpricedDeliveriesCount > 0 ? "warning" : "default"}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Sales Revenue Trend ({filters.granularity.toUpperCase()})</CardTitle>
                <CardDescription>
                  Billable INR aggregated by approved reconciliation date (Asia/Kolkata)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TimeSeriesChart
                  data={d.trend || []}
                  xKey="period"
                  mode="bar"
                  series={[
                    {
                      key: "billablePaise",
                      label: "Billable Sales",
                      color: "var(--gv-color-primary)",
                    },
                  ]}
                  valueFormatter={(v) => formatPaiseToInr(v)}
                  tickFormatter={(v) =>
                    v > 0 && v < 1000
                      ? `₹${(v / 100).toFixed(2)}`
                      : `₹${Math.round(v / 100).toLocaleString("en-IN")}`
                  }
                  ariaLabel="Sales revenue trend chart"
                />
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Shop-Wise Sales Breakdown</CardTitle>
                  <CardDescription>
                    Sorted by billable amount using shop snapshots
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table
                    columns={[
                      { key: "shopName", header: "Shop" },
                      {
                        key: "deliveryCount",
                        header: "Deliveries",
                        align: "right",
                        render: (r) => r.deliveryCount.toLocaleString("en-IN"),
                      },
                      {
                        key: "deliveredEggs",
                        header: "Delivered Eggs",
                        align: "right",
                        render: (r) => r.deliveredEggs.toLocaleString("en-IN"),
                      },
                      {
                        key: "billablePaise",
                        header: "Billable",
                        align: "right",
                        render: (r) => formatPaiseToInr(r.billablePaise),
                      },
                    ]}
                    rows={d.byShop || []}
                    keyField="shopId"
                    emptyTitle="No approved shop sales"
                    emptyDescription="No approved reconciliations match the current filters."
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Product-Wise Sales Breakdown</CardTitle>
                  <CardDescription>
                    Aggregated across line-item delivered counts and frozen prices
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table
                    columns={[
                      {
                        key: "itemName",
                        header: "Product",
                        render: (r) => (
                          <div>
                            <p className="font-medium text-ink-primary">
                              {r.itemName}
                            </p>
                            <p className="text-xs text-ink-secondary">
                              {r.eggType}
                              {r.grade ? ` · ${r.grade}` : ""}
                            </p>
                          </div>
                        ),
                      },
                      {
                        key: "deliveredEggs",
                        header: "Delivered Eggs",
                        align: "right",
                        render: (r) => r.deliveredEggs.toLocaleString("en-IN"),
                      },
                      {
                        key: "overrideLinesCount",
                        header: "Price Overrides",
                        align: "right",
                      },
                      {
                        key: "billablePaise",
                        header: "Billable",
                        align: "right",
                        render: (r) => formatPaiseToInr(r.billablePaise),
                      },
                    ]}
                    rows={d.byProduct || []}
                    keyField="inventoryItemId"
                    emptyTitle="No product sales"
                    emptyDescription="No approved line sales in this window."
                  />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Approved Sale Lines (Frozen Delivery Price Snapshots)</CardTitle>
                <CardDescription>
                  Each line retains the immutable unit price snapshot frozen on the delivery at creation/override time.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {(() => {
                  const lines = d.saleLines || [];
                  const pageSize = 15;
                  const totalPages = Math.max(1, Math.ceil(lines.length / pageSize));
                  const safePage = Math.min(saleLinePage, totalPages);
                  const pagedLines = lines
                    .slice((safePage - 1) * pageSize, safePage * pageSize)
                    .map((line, idx) => ({
                      ...line,
                      _lineKey: `${line.deliveryReference}-${line.itemName}-${(safePage - 1) * pageSize + idx}`,
                    }));
                  return (
                    <>
                      <Table
                        columns={[
                          { key: "deliveryReference", header: "Delivery" },
                          {
                            key: "reviewedAt",
                            header: "Approved At (IST)",
                            render: (r) => formatIstDateTime(r.reviewedAt),
                          },
                          { key: "shopName", header: "Shop" },
                          {
                            key: "itemName",
                            header: "Product",
                            render: (r) => (
                              <div className="text-xs">
                                <p className="font-medium text-ink-primary">
                                  {r.itemName}
                                </p>
                                <p className="text-ink-secondary">{r.eggType}</p>
                              </div>
                            ),
                          },
                          {
                            key: "deliveredEggs",
                            header: "Delivered Eggs",
                            align: "right",
                            render: (r) => r.deliveredEggs.toLocaleString("en-IN"),
                          },
                          {
                            key: "pricePerEggPaise",
                            header: "Frozen Price/Egg",
                            align: "right",
                            render: (r) => formatPaiseToInr(r.pricePerEggPaise),
                          },
                          {
                            key: "priceSource",
                            header: "Price Source",
                            render: (r) => (
                              <Badge
                                tone={
                                  r.priceSource === "ADMIN_OVERRIDE"
                                    ? "warning"
                                    : "neutral"
                                }
                              >
                                {r.priceSource}
                              </Badge>
                            ),
                          },
                          {
                            key: "lineBillablePaise",
                            header: "Billable",
                            align: "right",
                            render: (r) => (
                              <span className="font-semibold tabular-nums">
                                {formatPaiseToInr(r.lineBillablePaise)}
                              </span>
                            ),
                          },
                        ]}
                        rows={pagedLines}
                        keyField="_lineKey"
                        emptyTitle="No priced sale lines"
                        emptyDescription="No priced approved sale lines match the active filters."
                      />
                      <div className="p-3 border-t border-line">
                        <TablePagination
                          page={safePage}
                          totalPages={totalPages}
                          totalItems={lines.length}
                          onPageChange={setSaleLinePage}
                        />
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </>
        )
      )}
    </div>
  );
}

export function PaymentsReportSection({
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
    paymentMethod: "",
    verificationStatus: "",
    search: "",
    sortBy: "verifiedAt",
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
      setState((s) => ({
        ...s,
        loading: !waitingCustom,
        error: null,
      }));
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
      .getPaymentsReport(filters)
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
        if (active) {
          setState((prev) => ({ ...prev, loading: false, error }));
        }
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const d = state.data;

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={d?.dateRange}
        exportType="payments"
        exportingFormat={exportingFormat}
        onExport={(type, fmt) => onExport(type, fmt, filters)}
        extraControls={
          <>
            <Select
              label="Verification Status"
              options={PAYMENT_STATUS_OPTIONS}
              value={filters.verificationStatus}
              onChange={(e) =>
                updateFilters({ verificationStatus: e.target.value, page: 1 })
              }
            />
            <Select
              label="Method"
              options={[{ value: "", label: "All Methods" }, ...PAYMENT_METHOD_OPTIONS]}
              value={filters.paymentMethod}
              onChange={(e) =>
                updateFilters({ paymentMethod: e.target.value, page: 1 })
              }
            />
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
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ search: searchInput.trim(), page: 1 });
              }}
            >
              <Input
                label="Search Ref / UTR / Shop"
                placeholder="DEL-... or UTR..."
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

      {d && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryStat
              label="Verified Total Collections"
              value={formatPaiseToInr(d.summary?.totalVerifiedPaise || 0)}
              subtext={`${d.summary?.verifiedCount || 0} VERIFIED records`}
              tone="success"
            />
            <SummaryStat
              label="Verified UPI"
              value={formatPaiseToInr(d.summary?.verifiedUpiPaise || 0)}
              subtext={`${d.summary?.verifiedUpiCount || 0} UPI receipts`}
            />
            <SummaryStat
              label="Verified CASH"
              value={formatPaiseToInr(d.summary?.verifiedCashPaise || 0)}
              subtext={`${d.summary?.verifiedCashCount || 0} CASH receipts`}
            />
            <SummaryStat
              label="Pending Verification"
              value={formatPaiseToInr(d.summary?.pendingVerificationPaise || 0)}
              subtext={`${d.summary?.pendingCount || 0} pending (excluded from collected)`}
              tone="warning"
            />
            <SummaryStat
              label="Rejected Payments"
              value={formatPaiseToInr(d.summary?.rejectedPaise || 0)}
              subtext={`${d.summary?.rejectedCount || 0} rejected · ${d.summary?.submissionCount || 0} submitted`}
              tone="error"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Verified Collections Trend (by Verification Date)</CardTitle>
                <CardDescription>
                  Excludes pending and rejected submissions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TimeSeriesChart
                  data={d.trend || []}
                  xKey="date"
                  mode="bar"
                  series={[
                    { key: "upiPaise", label: "UPI", color: "var(--gv-color-primary)" },
                    { key: "cashPaise", label: "CASH", color: "var(--gv-color-accent)" },
                  ]}
                  valueFormatter={(v) => formatPaiseToInr(v)}
                  tickFormatter={(v) =>
                    v > 0 && v < 1000
                      ? `₹${(v / 100).toFixed(2)}`
                      : `₹${Math.round(v / 100).toLocaleString("en-IN")}`
                  }
                  ariaLabel="Verified collections trend chart"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Collection Method Distribution</CardTitle>
                <CardDescription>Verified UPI vs CASH share</CardDescription>
              </CardHeader>
              <CardContent>
                <DistributionChart
                  items={
                    (d.summary?.totalVerifiedPaise || 0) > 0
                      ? [
                          {
                            label: "UPI (Verified)",
                            value: d.summary.verifiedUpiPaise,
                            count: d.summary.verifiedUpiCount,
                            color: "var(--gv-color-primary)",
                          },
                          {
                            label: "CASH (Verified)",
                            value: d.summary.verifiedCashPaise,
                            count: d.summary.verifiedCashCount,
                            color: "var(--gv-color-accent)",
                          },
                        ].filter((x) => x.value > 0)
                      : []
                  }
                  valueFormatter={(v) => formatPaiseToInr(v)}
                  secondaryFormatter={(it) => `${it.count} payments`}
                  ariaLabel="Verified collection payment method split"
                />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Table
        columns={[
          { key: "deliveryReference", header: "Delivery" },
          { key: "shopName", header: "Shop" },
          { key: "paymentMethod", header: "Method" },
          {
            key: "amountPaise",
            header: "Amount",
            align: "right",
            render: (r) => (
              <span className="font-semibold tabular-nums">
                {formatPaiseToInr(r.amountPaise)}
              </span>
            ),
          },
          {
            key: "verificationStatus",
            header: "Status",
            render: (r) => (
              <Badge tone={getPaymentVerificationTone(r.verificationStatus)}>
                {r.verificationStatus}
              </Badge>
            ),
          },
          {
            key: "transactionReference",
            header: "Reference / Audit",
            render: (r) => (
              <div className="text-xs">
                <p>{r.transactionReference || r.rejectionReason || "—"}</p>
                <p className="text-ink-secondary">
                  By: {r.submittedBy}
                  {r.verifiedBy && r.verifiedBy !== "—"
                    ? ` · Verified: ${r.verifiedBy}`
                    : ""}
                </p>
              </div>
            ),
          },
          {
            key: "verifiedAt",
            header: "Verified / Submitted (IST)",
            render: (r) => formatIstDateTime(r.verifiedAt || r.submittedAt),
          },
        ]}
        rows={d?.rows || []}
        keyField="id"
        loading={state.loading}
        error={state.error}
        emptyTitle="No payment records found"
        emptyDescription="No payment submissions matched the selected criteria."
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

export function ReceivablesAndReconciliationSection({
  filterOptions,
  exportingFormat,
  onExport,
}) {
  const [mode, setMode] = useState("receivables");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    shopId: "",
    paymentStatus: "",
    creditClosure: "ALL",
    outstandingOnly: "true",
    mismatchesOnly: "false",
    search: "",
    sortBy: "outstandingPaise",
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
      setState((s) => ({
        ...s,
        loading: !waitingCustom,
        error: null,
      }));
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
      mode === "receivables"
        ? reportService.getReceivablesReport({
            datePreset: filters.datePreset,
            startDate: filters.startDate,
            endDate: filters.endDate,
            shopId: filters.shopId,
            paymentStatus: filters.paymentStatus,
            creditClosure: filters.creditClosure,
            outstandingOnly: filters.outstandingOnly,
            search: filters.search,
            sortBy:
              filters.sortBy === "reconciledAt" ||
              filters.sortBy === "outstandingPaise" ||
              filters.sortBy === "totalAmountDuePaise"
                ? filters.sortBy
                : "outstandingPaise",
            sortOrder: filters.sortOrder,
            page: filters.page,
            limit: filters.limit,
          })
        : reportService.getPaymentReconciliationReport({
            datePreset: filters.datePreset,
            startDate: filters.startDate,
            endDate: filters.endDate,
            shopId: filters.shopId,
            mismatchesOnly: filters.mismatchesOnly,
            search: filters.search,
            sortBy: "reconciledAt",
            sortOrder: filters.sortOrder,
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
        if (active) setState((prev) => ({ ...prev, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [mode, filters]);

  const d = state.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={mode === "receivables" ? "secondary" : "outline"}
          onClick={() => {
            setSearchInput("");
            setState((p) => ({ ...p, loading: true, data: null, error: null }));
            setFilters((p) => ({ ...p, search: "", page: 1 }));
            setMode("receivables");
          }}
        >
          Outstanding Receivables Report
        </Button>
        <Button
          size="sm"
          variant={mode === "reconciliation" ? "secondary" : "outline"}
          onClick={() => {
            setSearchInput("");
            setState((p) => ({ ...p, loading: true, data: null, error: null }));
            setFilters((p) => ({ ...p, search: "", page: 1 }));
            setMode("reconciliation");
          }}
        >
          Payment Consistency Audit (Read-Only)
        </Button>
      </div>

      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={d?.dateRange}
        exportType={
          mode === "receivables" ? "receivables" : "payment-reconciliation"
        }
        exportingFormat={exportingFormat}
        onExport={(type, fmt) =>
          onExport(
            type,
            fmt,
            mode === "receivables"
              ? {
                  datePreset: filters.datePreset,
                  startDate: filters.startDate,
                  endDate: filters.endDate,
                  shopId: filters.shopId,
                  paymentStatus: filters.paymentStatus,
                  creditClosure: filters.creditClosure,
                  outstandingOnly: filters.outstandingOnly,
                  search: filters.search,
                }
              : {
                  datePreset: filters.datePreset,
                  startDate: filters.startDate,
                  endDate: filters.endDate,
                  shopId: filters.shopId,
                  mismatchesOnly: filters.mismatchesOnly,
                  search: filters.search,
                }
          )
        }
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
            {mode === "receivables" ? (
              <>
                <Select
                  label="Credit Closure"
                  options={CREDIT_CLOSURE_FILTER_OPTIONS}
                  value={filters.creditClosure}
                  onChange={(e) =>
                    updateFilters({ creditClosure: e.target.value, page: 1 })
                  }
                />
                <Select
                  label="Payment Status"
                  options={[
                    { value: "", label: "All Statuses" },
                    ...DELIVERY_PAYMENT_STATUS_OPTIONS,
                  ]}
                  value={filters.paymentStatus}
                  onChange={(e) =>
                    updateFilters({ paymentStatus: e.target.value, page: 1 })
                  }
                />
                <Select
                  label="Balance Filter"
                  options={[
                    { value: "true", label: "Outstanding > ₹0 Only" },
                    { value: "false", label: "Include Fully Settled" },
                  ]}
                  value={filters.outstandingOnly}
                  onChange={(e) =>
                    updateFilters({ outstandingOnly: e.target.value, page: 1 })
                  }
                />
              </>
            ) : (
              <Select
                label="Audit Scope"
                options={[
                  { value: "false", label: "All Audited Deliveries" },
                  { value: "true", label: "Mismatches Only" },
                ]}
                value={filters.mismatchesOnly}
                onChange={(e) =>
                  updateFilters({ mismatchesOnly: e.target.value, page: 1 })
                }
              />
            )}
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

      {mode === "receivables" && d && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryStat
              label="Total Outstanding Receivables"
              value={formatPaiseToInr(d.summary?.totalOutstandingPaise || 0)}
              subtext="Authoritative due minus VERIFIED paid"
              tone="warning"
            />
            <SummaryStat
              label="Pending Verification"
              value={formatPaiseToInr(
                d.summary?.totalPendingVerificationPaise || 0
              )}
              subtext="Not deducted from outstanding until verified"
            />
            <SummaryStat
              label="Credit-Closed Outstanding"
              value={formatPaiseToInr(
                d.summary?.creditAuthorizedOutstandingPaise || 0
              )}
              subtext={`${d.summary?.creditAuthorizedCount || 0} credit-closed deliveries`}
              tone="error"
            />
            <SummaryStat
              label="Total Verified Paid (In Cohort)"
              value={formatPaiseToInr(d.summary?.totalVerifiedPaidPaise || 0)}
              tone="success"
            />
          </div>

          <Table
            columns={[
              { key: "deliveryReference", header: "Delivery Ref" },
              { key: "shopName", header: "Shop" },
              {
                key: "deliveryStatus",
                header: "Lifecycle",
                render: (r) => (
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={getDeliveryStatusTone(r.deliveryStatus)}>
                      {r.deliveryStatus}
                    </Badge>
                    <Badge tone={getDeliveryPaymentStatusTone(r.paymentStatus)}>
                      {r.paymentStatus}
                    </Badge>
                  </div>
                ),
              },
              {
                key: "originalAmountDuePaise",
                header: "Amount Due",
                align: "right",
                render: (r) => formatPaiseToInr(r.originalAmountDuePaise),
              },
              {
                key: "verifiedPaidPaise",
                header: "Verified Paid",
                align: "right",
                render: (r) => formatPaiseToInr(r.verifiedPaidPaise),
              },
              {
                key: "pendingVerificationPaise",
                header: "Pending Verif.",
                align: "right",
                render: (r) => formatPaiseToInr(r.pendingVerificationPaise),
              },
              {
                key: "outstandingPaise",
                header: "Outstanding",
                align: "right",
                render: (r) => (
                  <span className="font-semibold tabular-nums text-status-error">
                    {formatPaiseToInr(r.outstandingPaise)}
                  </span>
                ),
              },
              {
                key: "creditClosureAuthorized",
                header: "Credit Closure",
                render: (r) =>
                  r.creditClosureAuthorized ? (
                    <div className="text-xs">
                      <Badge tone="warning">Authorized</Badge>
                      <p className="mt-0.5 text-ink-secondary">
                        {formatIstDateTime(r.creditClosureAuthorizedAt)} ·{" "}
                        {r.creditClosureReason}
                        {r.creditClosureAuthorizedBy
                          ? ` (${r.creditClosureAuthorizedBy})`
                          : ""}
                      </p>
                    </div>
                  ) : (
                    "—"
                  ),
              },
            ]}
            rows={d.rows || []}
            keyField="deliveryId"
            loading={state.loading}
            error={state.error}
            emptyTitle="No receivables found"
            emptyDescription="No approved deliveries match the current receivable filters."
          />
        </>
      )}

      {mode === "reconciliation" && d && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <SummaryStat
              label="Deliveries Audited"
              value={String(d.summary?.totalDeliveriesChecked || 0)}
              subtext="Compares live PaymentRecord aggregates vs Delivery summary fields"
            />
            <SummaryStat
              label="Consistent Records"
              value={String(d.summary?.consistentCount || 0)}
              tone="success"
            />
            <SummaryStat
              label="Mismatches Flagged"
              value={String(d.summary?.mismatchCount || 0)}
              subtext="Read-only check; records are never silently altered"
              tone={d.summary?.mismatchCount > 0 ? "error" : "default"}
            />
          </div>

          <Table
            columns={[
              { key: "deliveryReference", header: "Delivery Ref" },
              { key: "shopName", header: "Shop" },
              {
                key: "isConsistent",
                header: "Consistency",
                render: (r) =>
                  r.isConsistent ? (
                    <Badge tone="success">CONSISTENT</Badge>
                  ) : (
                    <Badge tone="error">MISMATCH: {r.mismatches.join(", ")}</Badge>
                  ),
              },
              {
                key: "authoritativeDuePaise",
                header: "Auth / Stored Due",
                align: "right",
                render: (r) =>
                  `${formatPaiseToInr(r.authoritativeDuePaise)} / ${formatPaiseToInr(
                    r.storedDuePaise
                  )}`,
              },
              {
                key: "authoritativeVerifiedPaise",
                header: "Auth / Stored Verified",
                align: "right",
                render: (r) =>
                  `${formatPaiseToInr(
                    r.authoritativeVerifiedPaise
                  )} / ${formatPaiseToInr(r.storedVerifiedPaise)}`,
              },
              {
                key: "authoritativeOutstandingPaise",
                header: "Auth / Stored Outstanding",
                align: "right",
                render: (r) =>
                  `${formatPaiseToInr(
                    r.authoritativeOutstandingPaise
                  )} / ${formatPaiseToInr(r.storedOutstandingPaise)}`,
              },
              {
                key: "authoritativeStatus",
                header: "Auth / Stored Status",
                render: (r) => `${r.authoritativeStatus} / ${r.storedStatus}`,
              },
            ]}
            rows={d.rows || []}
            keyField="deliveryId"
            loading={state.loading}
            error={state.error}
            emptyTitle="No deliveries to audit"
            emptyDescription="No approved deliveries found in this date range."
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
