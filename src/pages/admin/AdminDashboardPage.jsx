import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Spinner,
  Table,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { adminDashboardService } from "../../services/adminDashboardService.js";

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const formatDateTime = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString();
};

const METRIC_ACCENTS = {
  green: "bg-status-success-bg text-status-success border-status-success-border",
  orange: "bg-brand-accent-subtle text-brand-accent border-status-warning-border",
  purple: "bg-status-info-bg text-status-info border-status-info-border",
  amber: "bg-status-warning-bg text-status-warning border-status-warning-border",
};

function MetricCard({ title, value, subtitle, icon: Icon, to, tone = "green" }) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 py-4">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
            {title}
          </p>
          <p className="text-2xl font-semibold text-ink-primary tabular-nums">
            {value}
          </p>
          <p className="text-xs text-ink-secondary">{subtitle}</p>
          {to && (
            <Link
              to={to}
              className="mt-1 inline-block text-xs font-semibold text-brand-primary underline-offset-2 hover:underline"
            >
              View details
            </Link>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
            METRIC_ACCENTS[tone] || METRIC_ACCENTS.green
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminDashboardPage() {
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  const loadMetrics = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await adminDashboardService.getMetrics();
      setState({ loading: false, data, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    let active = true;

    adminDashboardService
      .getMetrics()
      .then((data) => {
        if (active) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, data: null, error });
      });

    return () => {
      active = false;
    };
  }, []);

  const data = state.data;

  const pendingColumns = [
    { key: "fullName", header: "Name" },
    { key: "email", header: "Email" },
    {
      key: "role",
      header: "Role",
      render: (row) => <Badge tone="neutral">{row.role}</Badge>,
    },
    {
      key: "createdAt",
      header: "Requested",
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  const auditColumns = [
    {
      key: "action",
      header: "Action",
      render: (row) => <Badge tone="neutral">{row.action}</Badge>,
    },
    { key: "module", header: "Module" },
    { key: "description", header: "Description" },
    {
      key: "actor",
      header: "Performed By",
      render: (row) => row.actor?.fullName || "System",
    },
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Live operational metrics across warehouse stock, shops, personnel, and administrative activity."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.ADMIN_REPORTS}>
              <Button size="sm" variant="primary">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Reports &amp; Analytics</span>
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              loading={state.loading}
              onClick={loadMetrics}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        }
      />

      {state.loading && !data && (
        <div className="flex min-h-48 items-center justify-center rounded-md border border-line bg-surface p-8">
          <div className="flex items-center gap-3 text-sm text-ink-secondary">
            <Spinner size="md" />
            <span>Loading dashboard metrics...</span>
          </div>
        </div>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load dashboard metrics"
          action={
            <Button size="sm" variant="outline" onClick={loadMetrics}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {data && (
        <>
          {/* KPI Summary Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total Stock (Individual Eggs)"
              value={formatNumber(data.inventory.totalBaseEggs)}
              subtitle={`${formatNumber(data.inventory.availableBaseEggs)} available across ${data.inventory.productCount} products`}
              icon={Boxes}
              tone="orange"
              to={ROUTES.ADMIN_INVENTORY}
            />
            <MetricCard
              title="Registered Shops"
              value={formatNumber(data.shops.total)}
              subtitle={`${formatNumber(data.shops.active)} active · ${formatNumber(data.shops.inactive)} inactive`}
              icon={Store}
              tone="green"
              to={ROUTES.ADMIN_SHOPS}
            />
            <MetricCard
              title="Active Delivery Personnel"
              value={formatNumber(data.deliveryPersonnel.active)}
              subtitle={`${formatNumber(data.deliveryPersonnel.available)} available · ${formatNumber(data.deliveryPersonnel.total)} total`}
              icon={Users}
              tone="purple"
              to={ROUTES.ADMIN_DELIVERY_PERSONNEL}
            />
            <MetricCard
              title="Pending Approvals"
              value={formatNumber(data.deliveryPersonnel.pendingApproval)}
              subtitle={`${formatNumber(data.notifications.unreadCount)} unread notifications`}
              icon={Bell}
              tone="amber"
              to={ROUTES.ADMIN_DELIVERY_PERSONNEL_PENDING}
            />
          </div>

          {/* Pending Approvals & Low Stock Alerts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Pending Account Approvals</CardTitle>
                  <CardDescription>
                    Recent signup requests awaiting administrator review
                  </CardDescription>
                </div>
                <Link to={ROUTES.ADMIN_DELIVERY_PERSONNEL_PENDING}>
                  <Button size="sm" variant="outline">
                    Review Queue
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <Table
                  columns={pendingColumns}
                  rows={data.pendingApprovals}
                  keyField="id"
                  emptyTitle="No pending approvals"
                  emptyDescription="All submitted registrations have been reviewed."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Low-Stock Alerts</CardTitle>
                  <CardDescription>
                    Products at or below configured minimum stock threshold
                  </CardDescription>
                </div>
                <Link to={ROUTES.ADMIN_INVENTORY}>
                  <Button size="sm" variant="outline">
                    Open Inventory
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {data.inventory.lowStockItems.length === 0 ? (
                  <EmptyState
                    icon={AlertTriangle}
                    title={
                      data.inventory.productCount === 0
                        ? "No inventory products configured"
                        : "All products above minimum threshold"
                    }
                    description={
                      data.inventory.productCount === 0
                        ? "Create egg products in Warehouse Inventory to monitor stock levels."
                        : "Available warehouse stock meets or exceeds all minimum stock levels."
                    }
                  />
                ) : (
                  <div className="divide-y divide-line rounded-md border border-line">
                    {data.inventory.lowStockItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/admin/inventory/${item.id}`}
                            className="font-medium text-ink-primary hover:underline"
                          >
                            {item.itemName}
                          </Link>
                          <p className="text-xs text-ink-secondary">
                            Min threshold:{" "}
                            {formatNumber(item.minimumStockBaseEggs)} eggs
                            {item.minimumStockConfig
                              ? ` (${item.minimumStockConfig.inputQuantity} ${item.minimumStockConfig.inputUnit})`
                              : ""}
                          </p>
                        </div>
                        <Badge tone="warning" className="tabular-nums">
                          {formatNumber(item.availableBaseEggs)} eggs left
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Administrative Audit Activity */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-ink-secondary" />
                <div>
                  <CardTitle>Recent Administrative & Security Activity</CardTitle>
                  <CardDescription>
                    Latest entries recorded in the AuditLog collection
                  </CardDescription>
                </div>
              </div>
              <Link to={ROUTES.ADMIN_AUDIT_LOGS}>
                <Button size="sm" variant="outline">
                  Full Audit Log
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <Table
                columns={auditColumns}
                rows={data.recentAuditActivity}
                keyField="id"
                emptyTitle="No audit entries yet"
                emptyDescription="Administrative actions will appear here automatically."
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
