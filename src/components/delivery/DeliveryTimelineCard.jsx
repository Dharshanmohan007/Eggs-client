import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/index.js";
import { formatDateTime } from "../../utils/deliveryStatus.js";

export function DeliveryTimelineCard({ delivery }) {
  if (!delivery) return null;

  const steps = [
    {
      key: "created",
      label: "Order Created",
      done: Boolean(delivery.createdAt),
      timestamp: delivery.createdAt,
      actor: delivery.createdBy?.fullName,
    },
    {
      key: "assigned",
      label: `Assigned to Personnel (Cycle ${delivery.assignmentCycle})`,
      done: Boolean(delivery.assignedAt),
      timestamp: delivery.assignedAt,
      actor: delivery.assignedDeliveryPersonnel?.fullName,
    },
    {
      key: "accepted",
      label: "Driver Accepted Assignment",
      done: Boolean(delivery.acceptedAt),
      timestamp: delivery.acceptedAt,
      actor: delivery.assignedDeliveryPersonnel?.fullName,
    },
    {
      key: "dispatched",
      label: "Dispatched from Warehouse",
      done: Boolean(delivery.dispatchedAt),
      timestamp: delivery.dispatchedAt,
      actor: delivery.dispatchedBy?.fullName,
      note: delivery.dispatchNotes,
    },
    {
      key: "in_transit",
      label: "Journey Started (In Transit)",
      done: Boolean(delivery.startedAt),
      timestamp: delivery.startedAt,
      actor: delivery.assignedDeliveryPersonnel?.fullName,
    },
    {
      key: "reached_shop",
      label: "Reached Destination Shop",
      done: Boolean(delivery.reachedShopAt),
      timestamp: delivery.reachedShopAt,
      actor: delivery.assignedDeliveryPersonnel?.fullName,
    },
    {
      key: "reconciled",
      label: "Quantity Reconciliation Approved",
      done: Boolean(delivery.reconciledAt),
      timestamp: delivery.reconciledAt,
      actor: delivery.reconciledBy?.fullName,
    },
  ];

  if (delivery.cancelledAt) {
    steps.push({
      key: "cancelled",
      label: "Delivery Cancelled (Pre-Dispatch)",
      done: true,
      timestamp: delivery.cancelledAt,
      actor: delivery.cancelledBy?.fullName,
      note: delivery.cancellationReason,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Delivery Execution Timeline</CardTitle>
        <CardDescription>
          Chronological milestones across creation, acceptance, warehouse dispatch, transit, and shop arrival.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {steps.map((step) => (
            <li
              key={step.key}
              className="flex items-start gap-3 rounded-md border border-line bg-surface-subtle px-3.5 py-2.5 text-sm"
            >
              {step.done ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={
                      step.done
                        ? "font-medium text-ink-primary"
                        : "text-ink-secondary"
                    }
                  >
                    {step.label}
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {step.done ? formatDateTime(step.timestamp) : "Pending"}
                  </span>
                </div>
                {step.done && step.actor && (
                  <p className="text-xs text-ink-secondary">
                    By {step.actor}
                  </p>
                )}
                {step.note && (
                  <p className="text-xs text-ink-secondary">
                    Note: {step.note}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
