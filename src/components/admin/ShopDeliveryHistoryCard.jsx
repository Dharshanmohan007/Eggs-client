import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Table,
} from "../ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatIstDateTime,
  getDeliveryPaymentStatusTone,
  getDeliveryStatusTone,
} from "../../utils/deliveryStatus.js";

const fmtInt = (val) => Number(val || 0).toLocaleString("en-IN");

export function ShopDeliveryHistoryCard({ shopId }) {
  const [state, setState] = useState({
    loading: true,
    deliveries: [],
    totalItems: 0,
    error: null,
  });

  const loadDeliveries = useCallback(async () => {
    if (!shopId) return;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await deliveryService.listDeliveries({
        shopId,
        limit: 10,
        page: 1,
      });
      setState({
        loading: false,
        deliveries: data.deliveries || [],
        totalItems: data.pagination?.totalItems ?? (data.deliveries || []).length,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [shopId]);

  useEffect(() => {
    let active = true;
    if (!shopId) return undefined;

    deliveryService
      .listDeliveries({ shopId, limit: 10, page: 1 })
      .then((data) => {
        if (!active) return;
        setState({
          loading: false,
          deliveries: data.deliveries || [],
          totalItems:
            data.pagination?.totalItems ?? (data.deliveries || []).length,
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
  }, [shopId]);

  const columns = [
    {
      key: "deliveryReference",
      header: "Delivery",
      render: (row) => (
        <div>
          <Link
            to={`/admin/deliveries/${row.id}`}
            className="font-medium text-ink-primary hover:underline"
          >
            {row.deliveryReference}
          </Link>
          <p className="text-xs text-ink-muted">
            {formatIstDateTime(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: "deliveryStatus",
      header: "Status",
      render: (row) => (
        <Badge tone={getDeliveryStatusTone(row.deliveryStatus)}>
          {row.deliveryStatus}
        </Badge>
      ),
    },
    {
      key: "eggs",
      header: "Eggs",
      align: "right",
      render: (row) => (
        <div className="tabular-nums text-xs">
          <p className="font-medium text-ink-primary">
            {fmtInt(row.totalDispatchedBaseEggs || row.totalRequestedBaseEggs)}{" "}
            eggs
          </p>
          <p className="text-ink-muted">
            Req: {fmtInt(row.totalRequestedBaseEggs)}
          </p>
        </div>
      ),
    },
    {
      key: "payment",
      header: "Payment",
      align: "right",
      render: (row) => (
        <div className="flex flex-col items-end gap-1">
          <span className="tabular-nums text-xs font-medium text-ink-primary">
            {row.totalAmountDuePaise !== null &&
            row.totalAmountDuePaise !== undefined
              ? formatPaiseToInr(row.totalAmountDuePaise)
              : "—"}
          </span>
          <Badge tone={getDeliveryPaymentStatusTone(row.paymentStatus)}>
            {row.paymentStatus || "NOT_APPLICABLE"}
          </Badge>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Shop Delivery History</CardTitle>
            <CardDescription>
              {state.loading
                ? "Loading recent deliveries..."
                : `${fmtInt(state.totalItems)} recorded deliver${
                    state.totalItems === 1 ? "y" : "ies"
                  }`}
            </CardDescription>
          </div>
          <Link
            to={`${ROUTES.ADMIN_REPORTS}?tab=shops`}
            className="text-xs font-medium text-brand-primary hover:underline"
          >
            Shop Analytics
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <Table
          columns={columns}
          rows={state.deliveries}
          keyField="id"
          loading={state.loading}
          error={state.error}
          onRetry={loadDeliveries}
          emptyTitle="No deliveries recorded"
          emptyDescription="Deliveries created for this shop will appear here with status and billing summary."
        />
      </CardContent>
    </Card>
  );
}
