import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BarChart3, RefreshCw } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  Select,
  Spinner,
} from "../../components/ui/index.js";
import {
  DistributionChart,
  TimeSeriesChart,
} from "../../components/reports/ReportCharts.jsx";
import { ReportFilterBar } from "../../components/reports/ReportFilterBar.jsx";
import {
  PaymentsReportSection,
  ReceivablesAndReconciliationSection,
  SalesReportSection,
} from "../../components/reports/ReportFinancialSections.jsx";
import {
  DeliveriesReportSection,
  InventoryAndMovementsSection,
  PersonnelPerformanceSection,
  ReturnsDiscrepancySection,
  ShopPerformanceSection,
} from "../../components/reports/ReportOperationsSections.jsx";
import { reportService } from "../../services/reportService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  DELIVERY_PAYMENT_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
} from "../../utils/deliveryStatus.js";

const REPORT_TABS = [
  { id: "overview", label: "Analytics Overview" },
  { id: "deliveries", label: "Delivery Reports" },
  { id: "sales", label: "Sales Reports" },
  { id: "payments", label: "Payment Collections" },
  { id: "receivables", label: "Receivables & Audit" },
  { id: "inventory", label: "Inventory & Movements" },
  { id: "returns", label: "Damage & Returns" },
  { id: "shops", label: "Shop Performance" },
  { id: "personnel", label: "Delivery Personnel" },
];

const fmtInt = (val) => Number(val || 0).toLocaleString("en-IN");

function KpiTile({ label, value, subtitle, tone = "default" }) {
  const valueTone =
    tone === "success"
      ? "text-status-success"
      : tone === "warning"
      ? "text-status-warning"
      : tone === "error"
      ? "text-status-error"
      : "text-ink-primary";
  return (
    <Card>
      <CardContent className="p-3.5 space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
          {label}
        </p>
        <p className={`text-xl font-semibold tabular-nums ${valueTone}`}>
          {value}
        </p>
        {subtitle && (
          <p className="text-[11px] text-ink-muted leading-snug">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

function OverviewAnalyticsSection({ sharedFilterOptions, onLoadedOptions }) {
  const [filters, setFilters] = useState({
    datePreset: "LAST_30_DAYS",
    startDate: "",
    endDate: "",
    shopId: "",
    deliveryPersonnelId: "",
    inventoryItemId: "",
    eggType: "",
    deliveryStatus: "",
    paymentStatus: "",
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const [state, setState] = useState({ loading: true, data: null, error: null });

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
      .getDashboardAnalytics(filters)
      .then((res) => {
        if (!active) return;
        setState({ loading: false, data: res, error: null });
        if (res.filterOptions) onLoadedOptions(res.filterOptions);
      })
      .catch((error) => {
        if (active) setState((prev) => ({ ...prev, loading: false, error }));
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTick, onLoadedOptions]);

  const d = state.data;
  const opts = d?.filterOptions || sharedFilterOptions;
  const recTrend = d?.charts?.outstandingReceivablesOverTime;

  return (
    <div className="space-y-5">
      <ReportFilterBar
        filters={filters}
        onChangeFilter={updateFilters}
        dateRangeInfo={d?.dateRange}
        extraControls={
          <>
            <Select
              label="Shop"
              options={[
                { value: "", label: "All Shops" },
                ...(opts?.shops || []).map((s) => ({
                  value: s.id,
                  label: `${s.shopName}${s.status === "INACTIVE" ? " (Inactive)" : ""}`,
                })),
              ]}
              value={filters.shopId}
              onChange={(e) => updateFilters({ shopId: e.target.value })}
            />
            <Select
              label="Delivery Personnel"
              options={[
                { value: "", label: "All Personnel" },
                ...(opts?.drivers || []).map((u) => ({
                  value: u.id,
                  label: u.fullName,
                })),
              ]}
              value={filters.deliveryPersonnelId}
              onChange={(e) =>
                updateFilters({ deliveryPersonnelId: e.target.value })
              }
            />
            <Select
              label="Product"
              options={[
                { value: "", label: "All Products" },
                ...(opts?.products || []).map((p) => ({
                  value: p.id,
                  label: p.itemName,
                })),
              ]}
              value={filters.inventoryItemId}
              onChange={(e) =>
                updateFilters({ inventoryItemId: e.target.value })
              }
            />
            <Select
              label="Egg Type"
              options={[
                { value: "", label: "All Egg Types" },
                ...(opts?.eggTypes || []).map((t) => ({ value: t, label: t })),
              ]}
              value={filters.eggType}
              onChange={(e) => updateFilters({ eggType: e.target.value })}
            />
            <Select
              label="Delivery Status"
              options={DELIVERY_STATUS_OPTIONS}
              value={filters.deliveryStatus}
              onChange={(e) =>
                updateFilters({ deliveryStatus: e.target.value })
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
                updateFilters({ paymentStatus: e.target.value })
              }
            />
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                loading={state.loading}
                onClick={() => {
                  setState((p) => ({ ...p, loading: true }));
                  setRefreshTick((t) => t + 1);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh Metrics</span>
              </Button>
            </div>
          </>
        }
      />

      {state.error && <Alert variant="error">{state.error.message}</Alert>}

      {state.loading && !d ? (
        <div className="flex min-h-48 items-center justify-center">
          <Spinner label="Aggregating operational analytics" />
        </div>
      ) : (
        d && (
          <>
            {(d.kpis.unpricedLegacyCount ?? 0) > 0 && (
              <Alert variant="warning">
                {d.kpis.unpricedLegacyCount} approved delivery(s) have no unit prices configured and are excluded from INR receivables calculations.
              </Alert>
            )}

            {/* KPI Grid */}
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              <KpiTile
                label="Total Deliveries (Created)"
                value={fmtInt(d.kpis.totalDeliveries)}
                subtitle="Created inside selected IST window"
              />
              <KpiTile
                label="Deliveries Dispatched"
                value={fmtInt(d.kpis.deliveriesDispatched)}
                subtitle="Dispatched inside selected IST window"
              />
              <KpiTile
                label="In Transit (Live)"
                value={fmtInt(d.kpis.deliveriesInTransit)}
                subtitle="Currently on route to shop"
              />
              <KpiTile
                label="Awaiting Reconciliation"
                value={fmtInt(d.kpis.deliveriesAwaitingReconciliation)}
                subtitle="Reached shop; pending approved count"
                tone="warning"
              />
              <KpiTile
                label="Awaiting Return Inspect."
                value={fmtInt(d.kpis.deliveriesAwaitingWarehouseReturn)}
                subtitle="Reconciled with pending physical return"
                tone="warning"
              />

              <KpiTile
                label="Completed Deliveries"
                value={fmtInt(d.kpis.completedDeliveries)}
                subtitle="Closed inside selected IST window"
                tone="success"
              />
              <KpiTile
                label="Dispatched Eggs"
                value={fmtInt(d.kpis.totalDispatchedEggs)}
                subtitle="Eggs loaded by dispatch timestamp"
              />
              <KpiTile
                label="Approved Delivered Eggs"
                value={fmtInt(d.kpis.totalApprovedDeliveredEggs)}
                subtitle="Approved reconciliation counts only"
                tone="success"
              />
              <KpiTile
                label="Sound Returned Eggs"
                value={fmtInt(d.kpis.totalReturnedSoundEggs)}
                subtitle="Physically confirmed & restored (+)"
                tone="success"
              />
              <KpiTile
                label="Damaged Eggs (Total)"
                value={fmtInt(d.kpis.totalDamagedEggs)}
                subtitle={`Shop: ${fmtInt(
                  d.kpis.shopReconciledDamagedEggs
                )} · Dock: ${fmtInt(d.kpis.warehouseRejectedDamagedEggs)}`}
                tone={d.kpis.totalDamagedEggs > 0 ? "warning" : "default"}
              />

              <KpiTile
                label="Missing Eggs (Net)"
                value={fmtInt(d.kpis.totalMissingEggs)}
                subtitle="Final shortage net of authorized surplus"
                tone={d.kpis.totalMissingEggs > 0 ? "error" : "default"}
              />
              <KpiTile
                label="Verified Collections"
                value={formatPaiseToInr(d.kpis.totalVerifiedCollectionsPaise)}
                subtitle="VERIFIED payments by verifiedAt"
                tone="success"
              />
              <KpiTile
                label="Outstanding Receivables"
                value={formatPaiseToInr(d.kpis.totalOutstandingReceivablesPaise)}
                subtitle="Live uncollected balance across priced approved"
                tone={
                  d.kpis.totalOutstandingReceivablesPaise > 0
                    ? "error"
                    : "default"
                }
              />
              <KpiTile
                label="Pending Verifications"
                value={formatPaiseToInr(d.kpis.pendingPaymentVerificationPaise)}
                subtitle={`${fmtInt(
                  d.kpis.pendingPaymentVerificationCount
                )} live submissions awaiting review`}
                tone={
                  d.kpis.pendingPaymentVerificationPaise > 0
                    ? "warning"
                    : "default"
                }
              />
              <KpiTile
                label="Authorized Surplus"
                value={`+${fmtInt(d.kpis.totalSurplusEggs)}`}
                subtitle="Confirmed dock surplus over driver declaration"
              />
            </div>

            {/* Visualizations Grid */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Delivery Volume</CardTitle>
                  <CardDescription>
                    Created, dispatched, and completed counts by exact event date (IST)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <TimeSeriesChart
                    data={d.charts.dailyDeliveryVolume}
                    xKey="date"
                    mode="bar"
                    series={[
                      {
                        key: "created",
                        label: "Created",
                        color: "var(--gv-color-info)",
                      },
                      {
                        key: "dispatched",
                        label: "Dispatched",
                        color: "var(--gv-color-accent)",
                      },
                      {
                        key: "completed",
                        label: "Completed",
                        color: "var(--gv-color-primary)",
                      },
                    ]}
                    ariaLabel="Daily delivery volume chart"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Dispatched vs Approved Delivered Eggs</CardTitle>
                  <CardDescription>
                    Physical dispatch quantity vs approved shop-delivered quantity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <TimeSeriesChart
                    data={d.charts.deliveredEggsOverTime}
                    xKey="date"
                    mode="line"
                    series={[
                      {
                        key: "dispatchedEggs",
                        label: "Dispatched",
                        color: "var(--gv-color-accent)",
                      },
                      {
                        key: "deliveredEggs",
                        label: "Delivered (Approved)",
                        color: "var(--gv-color-primary)",
                      },
                    ]}
                    ariaLabel="Dispatched and delivered eggs trend"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Verified Payment Collections Over Time</CardTitle>
                  <CardDescription>
                    Strictly VERIFIED receipts by verification date (UPI &amp; CASH)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <TimeSeriesChart
                    data={d.charts.verifiedCollectionsOverTime}
                    xKey="date"
                    mode="bar"
                    series={[
                      {
                        key: "upiPaise",
                        label: "UPI",
                        color: "var(--gv-color-primary)",
                      },
                      {
                        key: "cashPaise",
                        label: "CASH",
                        color: "var(--gv-color-accent)",
                      },
                    ]}
                    valueFormatter={(v) => formatPaiseToInr(v)}
                    tickFormatter={(v) =>
                      v > 0 && v < 1000
                        ? `₹${(v / 100).toFixed(2)}`
                        : `₹${Math.round(v / 100).toLocaleString("en-IN")}`
                    }
                    ariaLabel="Verified payment collections chart"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>Outstanding Receivables Trend</CardTitle>
                    {recTrend?.openingOutstandingPaise !== undefined && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="info">Reconstructed Series</Badge>
                        <Badge tone="neutral">
                          Opening: {formatPaiseToInr(recTrend.openingOutstandingPaise)}
                        </Badge>
                        <Badge tone="neutral">
                          Closing: {formatPaiseToInr(recTrend.closingOutstandingPaise)}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <CardDescription>
                    Event-reconstructed running receivable balance (+billable at approval minus verified payments at verification; distinguishes historical flow from stored snapshots).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recTrend?.productFilterNotice && (
                    <Alert variant="info">{recTrend.productFilterNotice}</Alert>
                  )}
                  <TimeSeriesChart
                    data={recTrend?.series || []}
                    xKey="date"
                    mode="line"
                    series={[
                      {
                        key: "runningOutstandingPaise",
                        label: "Running Outstanding",
                        color: "var(--gv-color-error)",
                      },
                      {
                        key: "billableAddedPaise",
                        label: "Billable Added",
                        color: "var(--gv-color-accent)",
                      },
                      {
                        key: "verifiedCollectedPaise",
                        label: "Verified Collected",
                        color: "var(--gv-color-primary)",
                      },
                    ]}
                    valueFormatter={(v) => formatPaiseToInr(v)}
                    tickFormatter={(v) =>
                      v > 0 && v < 1000
                        ? `₹${(v / 100).toFixed(2)}`
                        : `₹${Math.round(v / 100).toLocaleString("en-IN")}`
                    }
                    ariaLabel="Reconstructed historical outstanding receivables trend"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Payment Method Distribution</CardTitle>
                  <CardDescription>Verified receipts split by UPI vs CASH</CardDescription>
                </CardHeader>
                <CardContent>
                  <DistributionChart
                    items={(d.charts.paymentMethodDistribution || []).map((m) => ({
                      label: m.method,
                      value: m.amountPaise,
                      count: m.count,
                      color:
                        m.method === "UPI"
                          ? "var(--gv-color-primary)"
                          : "var(--gv-color-accent)",
                    }))}
                    valueFormatter={(v) => formatPaiseToInr(v)}
                    secondaryFormatter={(it) => `${it.count} verified`}
                    ariaLabel="Payment method distribution chart"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Delivery Status Distribution</CardTitle>
                  <CardDescription>Deliveries created in period by current status</CardDescription>
                </CardHeader>
                <CardContent>
                  <DistributionChart
                    items={(d.charts.deliveryStatusDistribution || []).map((s) => ({
                      label: s.status,
                      value: s.count,
                    }))}
                    ariaLabel="Delivery status distribution chart"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Inventory Movement Distribution</CardTitle>
                  <CardDescription>
                    Ledger events by movement type (Stock-Mutating vs 0-Delta Write-Off)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DistributionChart
                    items={(d.charts.inventoryMovementDistribution || []).map((m) => ({
                      label: m.movementType,
                      value: m.eventCount,
                      category: m.category,
                      affected: m.totalAffectedEggs,
                      color:
                        m.category === "WRITE_OFF"
                          ? "var(--gv-color-warning)"
                          : "var(--gv-color-primary)",
                    }))}
                    secondaryFormatter={(it) =>
                      `${it.category} · ${fmtInt(it.affected)} eggs`
                    }
                    ariaLabel="Inventory movement distribution chart"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Damaged &amp; Missing Egg Trends</CardTitle>
                  <CardDescription>
                    Shop damaged, dock damaged, and final missing quantities over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <TimeSeriesChart
                    data={d.charts.damageAndMissingTrends}
                    xKey="date"
                    mode="bar"
                    series={[
                      {
                        key: "shopDamagedEggs",
                        label: "Shop Damaged",
                        color: "var(--gv-color-warning)",
                      },
                      {
                        key: "warehouseDamagedEggs",
                        label: "Dock Damaged",
                        color: "var(--gv-color-accent)",
                      },
                      {
                        key: "missingEggs",
                        label: "Net Missing",
                        color: "var(--gv-color-error)",
                      },
                    ]}
                    ariaLabel="Damaged and missing egg trend chart"
                  />
                </CardContent>
              </Card>
            </div>
          </>
        )
      )}
    </div>
  );
}

export function AdminReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(
    REPORT_TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const [filterOptions, setFilterOptions] = useState(null);
  const [exportingFormat, setExportingFormat] = useState(null);
  const [exportFeedback, setExportFeedback] = useState(null);

  useEffect(() => {
    if (filterOptions) return;
    let active = true;
    reportService
      .getDashboardAnalytics({ datePreset: "LAST_7_DAYS" })
      .then((res) => {
        if (active && res.filterOptions) setFilterOptions(res.filterOptions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [filterOptions]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setExportFeedback(null);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const handleExport = async (reportType, format, queryParams) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    setExportFeedback(null);
    try {
      const result = await reportService.exportReport(
        reportType,
        format,
        queryParams
      );
      setExportFeedback({
        variant: "success",
        message: `Downloaded ${result.filename} cleanly.`,
      });
    } catch (error) {
      setExportFeedback({
        variant: "error",
        message: error?.message || "Failed to generate report export.",
      });
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-5 font-sans">
      <PageHeader
        title="Operational Reports &amp; Business Analytics"
        description="Authoritative reporting across deliveries, frozen-price sales, collections, receivables, inventory ledger, losses, shops, and personnel (Asia/Kolkata)."
        actions={
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <BarChart3 className="h-4 w-4 text-brand-primary" />
            <span>Read-Only Reporting · Safe Integer Financials</span>
          </div>
        }
      />

      {exportFeedback && (
        <Alert variant={exportFeedback.variant}>{exportFeedback.message}</Alert>
      )}

      {/* Horizontal Scrollable Report Module Navigation */}
      <div
        role="tablist"
        aria-label="Operational report modules"
        className="flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {REPORT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
              className={
                isActive
                  ? "rounded-md bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-primary-fg shadow-xs cursor-pointer"
                  : "rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink-primary cursor-pointer"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && (
        <OverviewAnalyticsSection
          sharedFilterOptions={filterOptions}
          onLoadedOptions={setFilterOptions}
        />
      )}
      {activeTab === "deliveries" && (
        <DeliveriesReportSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "sales" && (
        <SalesReportSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "payments" && (
        <PaymentsReportSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "receivables" && (
        <ReceivablesAndReconciliationSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "inventory" && (
        <InventoryAndMovementsSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "returns" && (
        <ReturnsDiscrepancySection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "shops" && (
        <ShopPerformanceSection
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
      {activeTab === "personnel" && (
        <PersonnelPerformanceSection
          filterOptions={filterOptions}
          exportingFormat={exportingFormat}
          onExport={handleExport}
        />
      )}
    </div>
  );
}
