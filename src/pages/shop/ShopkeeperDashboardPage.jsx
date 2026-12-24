import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Store } from "lucide-react";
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
  Table,
  TablePagination,
} from "../../components/ui/index.js";
import { shopkeeperService } from "../../services/shopkeeperService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  DELIVERY_STATUS_OPTIONS,
  formatIstDateTime,
  formatUnitQuantity,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
} from "../../utils/deliveryStatus.js";

const fmtInt = (val) => Number(val || 0).toLocaleString("en-IN");

function SummaryCard({ label, value, subtitle, tone = "default" }) {
  const valueClass =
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
        <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
          {label}
        </p>
        <p className={`text-xl font-semibold tabular-nums ${valueClass}`}>
          {value}
        </p>
        {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

export function ShopkeeperDashboardPage() {
  const [filters, setFilters] = useState({
    deliveryStatus: "",
    page: 1,
    limit: 15,
  });
  const [state, setState] = useState({
    loading: true,
    data: null,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const loadDashboard = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await shopkeeperService.getDashboard(filters);
      setState({
        loading: false,
        data: res,
        pagination: res.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filters]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const d = state.data;
  const shop = d?.shop;
  const statusInfo = d?.shopStatusInfo;
  const summary = d?.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        title={shop ? shop.shopName : "Shopkeeper Dashboard"}
        description={
          shop
            ? `${[shop.area, shop.city].filter(Boolean).join(", ")} · Owner: ${shop.ownerName}`
            : "Linked shop overview, delivery history, and billing summary."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {shop && (
              <Badge tone={shop.status === "ACTIVE" ? "success" : "warning"}>
                Shop: {shop.status}
              </Badge>
            )}
            <Button
              size="sm"
              variant="outline"
              loading={state.loading}
              onClick={loadDashboard}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
          </div>
        }
      />

      {statusInfo?.isInactive && statusInfo.readOnlyNotice && (
        <Alert variant="warning" title="Shop Currently Inactive (Read-Only Mode)">
          {statusInfo.readOnlyNotice}
        </Alert>
      )}

      {statusInfo?.phaseNote && (
        <Alert variant="info">{statusInfo.phaseNote}</Alert>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load shop dashboard"
          action={
            <Button size="sm" variant="outline" onClick={loadDashboard}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {state.loading && !d ? (
        <div className="flex min-h-48 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" label="Loading shopkeeper dashboard" />
        </div>
      ) : (
        d && (
          <>
            {/* Linked Shop Profile Summary Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-brand-primary" />
                  <div>
                    <CardTitle>Linked Shop Profile</CardTitle>
                    <CardDescription>
                      Verified retail outlet linked to your account
                    </CardDescription>
                  </div>
                </div>
                <Badge tone={shop.status === "ACTIVE" ? "success" : "neutral"}>
                  {shop.status}
                </Badge>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-ink-secondary">Contact Phone</p>
                  <p className="font-medium text-ink-primary">{shop.phone}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Address</p>
                  <p className="text-ink-primary">
                    {shop.address}
                    {shop.city ? `, ${shop.city}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">
                    Approved Delivered Eggs
                  </p>
                  <p className="font-semibold tabular-nums text-ink-primary">
                    {fmtInt(summary?.totalApprovedDeliveredEggs)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">
                    Account Holder
                  </p>
                  <p className="font-medium text-ink-primary">
                    {d.user?.fullName}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Real Shop Summary KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                label="Total Deliveries"
                value={fmtInt(summary?.totalDeliveries)}
                subtitle={`${fmtInt(summary?.activeDeliveries)} active · ${fmtInt(
                  summary?.completedDeliveries
                )} completed`}
              />
              <SummaryCard
                label="Total Billed (Approved)"
                value={formatPaiseToInr(summary?.totalBillablePaise || 0)}
                subtitle={
                  summary?.unpricedDeliveriesCount > 0
                    ? `${summary.unpricedDeliveriesCount} unpriced legacy deliveries`
                    : "From approved reconciliations"
                }
              />
              <SummaryCard
                label="Verified Payments"
                value={formatPaiseToInr(summary?.totalVerifiedPaidPaise || 0)}
                subtitle="Confirmed by warehouse admin"
                tone="success"
              />
              <SummaryCard
                label="Outstanding Balance"
                value={formatPaiseToInr(summary?.totalOutstandingPaise || 0)}
                subtitle="Approved billable minus verified"
                tone={
                  (summary?.totalOutstandingPaise || 0) > 0
                    ? "error"
                    : "default"
                }
              />
            </div>

            {/* Delivery History Filter & Table */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle>Shop Delivery &amp; Billing History</CardTitle>
                  <CardDescription>
                    Historical and active deliveries recorded for {shop.shopName}
                  </CardDescription>
                </div>
                <div className="w-full sm:w-64">
                  <Select
                    aria-label="Filter by delivery status"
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
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table
                  columns={[
                    {
                      key: "deliveryReference",
                      header: "Delivery & Timeline",
                      render: (r) => (
                        <div className="space-y-0.5 text-xs">
                          <p className="text-sm font-semibold text-ink-primary">
                            {r.deliveryReference}
                          </p>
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
                      key: "deliveryStatus",
                      header: "Status & Driver",
                      render: (r) => (
                        <div className="space-y-1 text-xs">
                          <Badge tone={getDeliveryStatusTone(r.deliveryStatus)}>
                            {r.deliveryStatus}
                          </Badge>
                          {r.driver && (
                            <p className="text-ink-secondary">
                              Driver: {r.driver.fullName}
                              {r.driver.phone ? ` (${r.driver.phone})` : ""}
                            </p>
                          )}
                        </div>
                      ),
                    },
                    {
                      key: "quantities",
                      header: "Quantities",
                      render: (r) => (
                        <div className="text-xs space-y-0.5">
                          <p className="text-ink-secondary">
                            {(r.itemsSummary || [])
                              .map((it) =>
                                `${it.itemName}: ${formatUnitQuantity(
                                  it.requestedQuantity,
                                  it.requestedUnit
                                )}`
                              )
                              .join(" · ")}
                          </p>
                          {r.reconciliationApproved ? (
                            <p className="tabular-nums text-ink-primary">
                              Delivered: <strong>{fmtInt(r.deliveredEggs)}</strong>{" "}
                              · Undelivered: {fmtInt(r.undeliveredEggs)} ·
                              Damaged: {fmtInt(r.damagedEggs)}
                            </p>
                          ) : (
                            <p className="tabular-nums text-ink-muted">
                              Requested: {fmtInt(r.totalRequestedBaseEggs)} eggs
                              {r.totalDispatchedBaseEggs > 0
                                ? ` · Dispatched: ${fmtInt(
                                    r.totalDispatchedBaseEggs
                                  )}`
                                : ""}
                            </p>
                          )}
                        </div>
                      ),
                    },
                    {
                      key: "billing",
                      header: "Billing (Verified)",
                      align: "right",
                      render: (r) => {
                        const b = r.billingSummary;
                        return (
                          <div className="text-xs tabular-nums space-y-1">
                            <div className="flex justify-end">
                              <Badge
                                tone={getDeliveryPaymentStatusTone(
                                  b?.paymentStatus
                                )}
                              >
                                {b?.paymentStatus || "NOT_APPLICABLE"}
                              </Badge>
                            </div>
                            {b?.pricingConfigured ? (
                              <>
                                <p>
                                  Due:{" "}
                                  <strong>
                                    {formatPaiseToInr(b.totalAmountDuePaise)}
                                  </strong>
                                </p>
                                <p className="text-status-success">
                                  Paid: {formatPaiseToInr(b.verifiedPaidPaise)}
                                </p>
                                <p className="font-semibold text-status-error">
                                  Bal: {formatPaiseToInr(b.outstandingPaise)}
                                </p>
                              </>
                            ) : (
                              <p className="text-ink-muted">
                                {r.reconciliationApproved
                                  ? "Unpriced legacy record"
                                  : "Awaiting delivery completion"}
                              </p>
                            )}
                          </div>
                        );
                      },
                    },
                  ]}
                  rows={d.deliveries || []}
                  keyField="id"
                  loading={state.loading}
                  emptyTitle="No deliveries recorded yet"
                  emptyDescription="Deliveries assigned to your shop will appear here with status, quantities, and verified billing."
                  className="border-0 rounded-none"
                />
              </CardContent>
            </Card>

            <TablePagination
              page={state.pagination.page}
              totalPages={state.pagination.totalPages}
              totalItems={state.pagination.totalItems}
              onPageChange={(page) =>
                setFilters((prev) => ({ ...prev, page }))
              }
            />
          </>
        )
      )}
    </div>
  );
}
