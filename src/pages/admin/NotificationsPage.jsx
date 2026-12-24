import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Select,
  Spinner,
  TablePagination,
} from "../../components/ui/index.js";
import { notificationService } from "../../services/notificationService.js";
import { useAuth } from "../../hooks/useAuth.js";

const resolveEntityRoute = (entityType, entityId, role) => {
  if (!entityId) return null;
  if (entityType === "PaymentRecord") {
    return role === "DELIVERY_PERSONNEL"
      ? `/delivery/payment/${entityId}`
      : `/admin/deliveries/${entityId}`;
  }
  if (entityType === "DeliveryReconciliation") {
    return role === "DELIVERY_PERSONNEL"
      ? `/delivery/deliveries/${entityId}/reconciliation`
      : `/admin/deliveries/${entityId}`;
  }
  if (entityType === "WarehouseReturn") {
    return role === "DELIVERY_PERSONNEL"
      ? `/delivery/deliveries/${entityId}/return`
      : `/admin/deliveries/${entityId}`;
  }
  if (entityType === "Delivery") {
    return role === "DELIVERY_PERSONNEL"
      ? `/delivery/deliveries/${entityId}`
      : `/admin/deliveries/${entityId}`;
  }
  if (role === "DELIVERY_PERSONNEL") return null;
  if (entityType === "User") return `/admin/delivery-personnel/${entityId}`;
  if (entityType === "InventoryItem") return `/admin/inventory/${entityId}`;
  if (entityType === "Shop") return `/admin/shops/${entityId}`;
  return null;
};

export function NotificationsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState({ isRead: "", page: 1 });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    unreadCount: 0,
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadNotifications = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await notificationService.listNotifications({
        isRead: filter.isRead || undefined,
        page: filter.page,
        limit: 20,
      });
      setState({
        loading: false,
        rows: result.notifications,
        unreadCount: result.unreadCount,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filter.isRead, filter.page]);

  useEffect(() => {
    let active = true;

    notificationService
      .listNotifications({
        isRead: filter.isRead || undefined,
        page: filter.page,
        limit: 20,
      })
      .then((result) => {
        if (!active) return;
        setState({
          loading: false,
          rows: result.notifications,
          unreadCount: result.unreadCount,
          pagination: result.pagination,
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setState((prev) => ({ ...prev, loading: false, error }));
      });

    return () => {
      active = false;
    };
  }, [filter.isRead, filter.page]);

  const handleMarkRead = async (id) => {
    if (markingId) return;
    setMarkingId(id);
    setFeedback(null);
    try {
      await notificationService.markAsRead(id);
      await loadNotifications();
    } catch (error) {
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to update notification.",
      });
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setFeedback(null);
    try {
      await notificationService.markAllAsRead();
      setFeedback({
        variant: "success",
        message: "All unread notifications marked as read.",
      });
      await loadNotifications();
    } catch (error) {
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to mark all notifications as read.",
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin Notifications"
        description={`Operational alerts and account notifications scoped to your account (${state.unreadCount} unread).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filter.isRead}
              options={[
                { value: "", label: "All Notifications" },
                { value: "false", label: "Unread Only" },
                { value: "true", label: "Read Only" },
              ]}
              onChange={(e) =>
                setFilter({ isRead: e.target.value, page: 1 })
              }
            />
            <Button
              size="sm"
              variant="outline"
              disabled={state.unreadCount === 0}
              loading={markingAll}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
          </div>
        }
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}

      {state.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" />
        </div>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load notifications"
          action={
            <Button size="sm" variant="outline" onClick={loadNotifications}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {!state.loading && !state.error && state.rows.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You have no matching notifications at this time."
        />
      )}

      {!state.loading && state.rows.length > 0 && (
        <Card>
          <CardContent className="divide-y divide-line p-0">
            {state.rows.map((notif) => {
              const targetUrl = resolveEntityRoute(
                notif.relatedEntityType,
                notif.relatedEntityId,
                user?.role
              );

              return (
                <div
                  key={notif.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-primary">
                        {notif.title}
                      </span>
                      <Badge tone={notif.isRead ? "neutral" : "warning"}>
                        {notif.isRead ? "READ" : "UNREAD"}
                      </Badge>
                      <Badge tone="neutral">{notif.type}</Badge>
                    </div>
                    <p className="text-sm text-ink-secondary">{notif.message}</p>
                    <p className="text-xs text-ink-muted">
                      {new Date(notif.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {targetUrl && (
                      <Link to={targetUrl}>
                        <Button size="sm" variant="outline">
                          Inspect
                        </Button>
                      </Link>
                    )}
                    {!notif.isRead && (
                      <Button
                        size="sm"
                        loading={markingId === notif.id}
                        onClick={() => handleMarkRead(notif.id)}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilter((prev) => ({ ...prev, page: nextPage }))
        }
      />
    </div>
  );
}
