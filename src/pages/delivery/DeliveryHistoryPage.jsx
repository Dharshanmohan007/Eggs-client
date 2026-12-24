import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, History, IndianRupee } from "lucide-react";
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
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatDateTime,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
  getReturnStatusTone,
} from "../../utils/deliveryStatus.js";

export function DeliveryHistoryPage() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const loadHistory = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await deliveryService.listMyDeliveries({
        deliveryStatus: "COMPLETED",
        page,
        limit: 12,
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
  }, [page]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-ink-primary">
          <History className="h-5 w-5 text-brand-primary" />
          <span>Completed Delivery History</span>
        </h1>
        <p className="text-xs text-ink-secondary">
          Closed delivery orders, warehouse return confirmations, and remaining credit settlement links.
        </p>
      </div>

      {state.loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <Spinner label="Loading completed deliveries" />
        </div>
      ) : state.error ? (
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadHistory}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      ) : state.rows.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed deliveries yet"
          description="Deliveries appear here once warehouse returns and closure checks are completed."
        />
      ) : (
        <div className="space-y-3">
          {state.rows.map((d) => (
            <Card key={d.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-primary">
                      {d.deliveryReference}
                    </p>
                    <p className="text-sm text-ink-primary">
                      {d.shopSnapshot?.shopName}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      Closed: {formatDateTime(d.closedAt || d.completedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={getDeliveryStatusTone(d.deliveryStatus)}>
                      {d.deliveryStatus}
                    </Badge>
                    <Badge tone={getReturnStatusTone(d.returnStatus)}>
                      RET: {d.returnStatus}
                    </Badge>
                    <Badge tone={getDeliveryPaymentStatusTone(d.paymentStatus)}>
                      PAY: {d.paymentStatus}
                    </Badge>
                    {d.creditClosure?.authorized && (
                      <Badge tone="warning">Credit Closure</Badge>
                    )}
                  </div>
                </div>

                {d.totalAmountDuePaise !== null && (
                  <div className="grid grid-cols-2 gap-2 rounded-md border border-line bg-surface-subtle p-2.5 text-xs tabular-nums">
                    <div>
                      <span className="text-ink-secondary">Billable Total: </span>
                      <strong className="text-ink-primary">
                        {formatPaiseToInr(d.totalAmountDuePaise)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-ink-secondary">Outstanding: </span>
                      <strong className="text-ink-primary">
                        {formatPaiseToInr(d.outstandingPaise)}
                      </strong>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Link to={`/delivery/deliveries/${d.id}`} className="flex-1">
                    <Button size="md" variant="outline" fullWidth>
                      Delivery Details
                    </Button>
                  </Link>
                  {d.creditClosure?.authorized &&
                    d.outstandingPaise > 0 && (
                      <Link
                        to={`/delivery/payment/${d.id}`}
                        className="flex-1"
                      >
                        <Button size="md" variant="primary" fullWidth>
                          <IndianRupee className="h-4 w-4" />
                          <span>Collect Credit Payment</span>
                        </Button>
                      </Link>
                    )}
                </div>
              </CardContent>
            </Card>
          ))}

          <TablePagination
            page={state.pagination.page}
            totalPages={state.pagination.totalPages}
            totalItems={state.pagination.totalItems}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
