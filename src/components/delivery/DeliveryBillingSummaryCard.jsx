import { Alert, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/index.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import { getDeliveryPaymentStatusTone } from "../../utils/deliveryStatus.js";

export function DeliveryBillingSummaryCard({ financialSummary, eligibility }) {
  if (!eligibility?.isReconciledAndApproved) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Billing &amp; Financial Summary</CardTitle>
          <CardDescription>
            Authoritative INR paise billing is calculated from approved delivered quantities only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="info">
            Payment collection opens once quantity reconciliation is APPROVED and the delivery status is RECONCILED. Undelivered and damaged quantities are never billed.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const {
    totalAmountDuePaise,
    verifiedPaidPaise,
    pendingVerificationPaise,
    rejectedPaymentPaise,
    outstandingPaise,
    availableHeadroomPaise,
    paymentStatus,
    pricingConfigured,
    lineBreakdowns = [],
  } = financialSummary || {};

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Billing &amp; Financial Summary</CardTitle>
            <CardDescription>
              Option A billing: approved delivered eggs × immutable unit price snapshot (INR). Undelivered and damaged eggs are non-billable.
            </CardDescription>
          </div>
          {paymentStatus && (
            <Badge tone={getDeliveryPaymentStatusTone(paymentStatus)}>
              {paymentStatus}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!pricingConfigured && (
          <Alert variant="warning">
            Catalog or override pricing was not configured on one or more delivery lines at order creation. Historical records remain unchanged; payment submission is unavailable for unpriced deliveries.
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Approved Total Due</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-primary">
              {formatPaiseToInr(totalAmountDuePaise)}
            </p>
          </div>

          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Verified Paid</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-primary">
              {formatPaiseToInr(verifiedPaidPaise ?? 0)}
            </p>
          </div>

          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Pending Verification</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-primary">
              {formatPaiseToInr(pendingVerificationPaise ?? 0)}
            </p>
          </div>

          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Rejected Total</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-primary">
              {formatPaiseToInr(rejectedPaymentPaise ?? 0)}
            </p>
          </div>

          <div className="col-span-2 rounded-md border border-line bg-surface-subtle p-3 lg:col-span-1">
            <p className="text-xs text-ink-secondary">Outstanding Balance</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-primary">
              {formatPaiseToInr(outstandingPaise)}
            </p>
            {pricingConfigured && (
              <p className="mt-0.5 text-[11px] tabular-nums text-ink-secondary">
                Submittable headroom: {formatPaiseToInr(availableHeadroomPaise ?? 0)}
              </p>
            )}
          </div>
        </div>

        {lineBreakdowns.length > 0 && (
          <div className="overflow-x-auto rounded-md border border-line">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-surface-subtle text-ink-secondary">
                <tr>
                  <th className="px-3 py-2 font-medium">Product</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Approved Delivered
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Undelivered / Damaged
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Price / Egg
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Line Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {lineBreakdowns.map((line) => (
                  <tr key={line.inventoryItem}>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-ink-primary">
                        {line.itemNameSnapshot}
                      </p>
                      <p className="text-[11px] text-ink-secondary">
                        {[line.eggTypeSnapshot, line.gradeSnapshot]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-ink-primary">
                      {Number(line.deliveredEggs || 0).toLocaleString()} eggs
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-secondary">
                      {Number(line.undeliveredEggs || 0).toLocaleString()} undel. ·{" "}
                      {Number(line.damagedEggs || 0).toLocaleString()} dmg.
                      <span className="block text-[10px]">
                        (Non-billable ₹0.00)
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span className="font-medium text-ink-primary">
                        {formatPaiseToInr(line.pricePerEggPaise)}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-ink-secondary">
                        {line.priceSource}
                        {line.priceOverrideReason
                          ? ` — ${line.priceOverrideReason}`
                          : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-ink-primary">
                      {formatPaiseToInr(line.lineAmountDuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
