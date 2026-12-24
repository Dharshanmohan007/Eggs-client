import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/index.js";
import {
  formatDateTime,
  getReturnStatusTone,
} from "../../utils/deliveryStatus.js";

export function WarehouseReturnHistoryCard({
  warehouseReturn,
  inventoryMovements = [],
}) {
  if (!warehouseReturn && (!inventoryMovements || inventoryMovements.length === 0)) {
    return null;
  }

  return (
    <div className="space-y-4">
      {warehouseReturn && (
        <Card>
          <CardHeader>
            <CardTitle>Return Submission &amp; Inspection Audit History</CardTitle>
            <CardDescription>
              Immutable historical declarations by delivery personnel and physical warehouse dock inspection records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {(warehouseReturn.submissions || []).map((sub) => (
                <div
                  key={sub.submissionNumber}
                  className="rounded-md border border-line bg-surface-subtle p-3 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink-primary">
                      Driver Declaration #{sub.submissionNumber} ·{" "}
                      {sub.submittedBy?.fullName || "Delivery Personnel"}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-ink-secondary">
                        {formatDateTime(sub.submittedAt)}
                      </span>
                      <Badge
                        tone={getReturnStatusTone(
                          sub.inspectionDecision?.status === "CONFIRMED"
                            ? "CONFIRMED"
                            : sub.inspectionDecision?.status ===
                              "RETURNED_FOR_CORRECTION"
                            ? "RETURNED_FOR_CORRECTION"
                            : "SUBMITTED"
                        )}
                      >
                        {sub.inspectionDecision?.status || "PENDING"}
                      </Badge>
                    </div>
                  </div>

                  {sub.driverNotes && (
                    <p className="text-ink-secondary">
                      <strong>Driver Notes:</strong> {sub.driverNotes}
                    </p>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-line text-ink-secondary">
                        <tr>
                          <th className="py-1 pr-3 font-medium">Product</th>
                          <th className="py-1 px-2 text-right font-medium">
                            Approved Undeliv.
                          </th>
                          <th className="py-1 px-2 text-right font-medium">
                            Declared Returned
                          </th>
                          <th className="py-1 px-2 text-right font-medium">
                            Declared Shortage
                          </th>
                          <th className="py-1 pl-2 font-medium">
                            Driver Reason
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {(sub.items || []).map((item) => (
                          <tr key={item.inventoryItem}>
                            <td className="py-1.5 pr-3 font-medium text-ink-primary">
                              {item.itemNameSnapshot}
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums">
                              {Number(item.approvedUndeliveredEggs).toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums">
                              {Number(item.driverReturnedEggs).toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 text-right tabular-nums">
                              {Number(item.driverShortageEggs).toLocaleString()}
                            </td>
                            <td className="py-1.5 pl-2 text-ink-secondary">
                              {item.driverDiscrepancyReason || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            {(warehouseReturn.inspectionHistory || []).length > 0 && (
              <div className="space-y-2 border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Warehouse Inspection Decisions
                </p>
                {warehouseReturn.inspectionHistory.map((hist, idx) => (
                  <div
                    key={`${hist.submissionNumber}-${idx}`}
                    className="rounded-md border border-line bg-surface p-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink-primary">
                        Attempt #{hist.submissionNumber} — {hist.decision}
                      </span>
                      <span className="text-ink-secondary">
                        by {hist.inspectedBy?.fullName || "Administrator"} ·{" "}
                        {formatDateTime(hist.inspectedAt)}
                      </span>
                    </div>
                    {hist.reason && (
                      <p className="text-ink-secondary">
                        <strong>Notes / Reason:</strong> {hist.reason}
                      </p>
                    )}
                    {hist.totals && (
                      <p className="tabular-nums text-ink-secondary">
                        Received:{" "}
                        <strong>{hist.totals.warehouseReceivedEggs}</strong> ·
                        Sound Accepted:{" "}
                        <strong>{hist.totals.acceptedSoundEggs}</strong> ·
                        Damaged Rejected:{" "}
                        <strong>{hist.totals.rejectedDamagedEggs}</strong> ·
                        {(hist.totals.warehouseShortageEggs ?? 0) > 0 && (
                          <>
                            Dock Short:{" "}
                            <strong>{hist.totals.warehouseShortageEggs}</strong>{" "}
                            ·{" "}
                          </>
                        )}
                        {(hist.totals.warehouseSurplusEggs ?? 0) > 0 && (
                          <>
                            Authorized Surplus:{" "}
                            <strong>
                              +{hist.totals.warehouseSurplusEggs}
                            </strong>{" "}
                            ·{" "}
                          </>
                        )}
                        Missing Write-Off:{" "}
                        <strong>{hist.totals.finalMissingEggs}</strong>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(warehouseReturn.items || []).some(
              (item) => item.warehouseSurplusEggs > 0
            ) && (
              <div className="space-y-2 border-t border-line pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Authorized Surplus Classifications
                </p>
                {warehouseReturn.items
                  .filter((item) => item.warehouseSurplusEggs > 0)
                  .map((item) => (
                    <div
                      key={item.inventoryItem}
                      className="rounded-md border border-line bg-surface p-3 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink-primary">
                          {item.itemNameSnapshot} (+{item.warehouseSurplusEggs}{" "}
                          surplus over driver count {item.driverReturnedEggs})
                        </span>
                        <Badge tone="info">{item.surplusClassification}</Badge>
                      </div>
                      <p className="text-ink-secondary">
                        <strong>Authorized By:</strong>{" "}
                        {item.surplusAuthorizedBy?.fullName || "Administrator"} ·{" "}
                        {formatDateTime(item.surplusAuthorizedAt)}
                      </p>
                      <p className="text-ink-secondary">
                        <strong>Justification:</strong> {item.surplusReason}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {inventoryMovements && inventoryMovements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Return &amp; Write-Off Inventory Ledger Entries</CardTitle>
            <CardDescription>
              Immutable warehouse stock restorations (RETURN_IN) and non-balance write-offs (0 delta).
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-y border-line bg-surface-subtle text-ink-secondary">
                  <tr>
                    <th className="px-4 py-2.5">Movement Type</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5 text-right">Qty (Eggs)</th>
                    <th className="px-4 py-2.5 text-right">Stock Delta</th>
                    <th className="px-4 py-2.5 text-right">Balance</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {inventoryMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5">
                        <Badge
                          tone={
                            m.movementType === "RETURN_IN"
                              ? "success"
                              : "warning"
                          }
                        >
                          {m.movementType}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-ink-primary">
                        {m.itemSnapshot?.itemName || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {Number(
                          m.affectedBaseEggs ?? m.enteredQuantity
                        ).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {m.baseQuantityDelta === 0
                          ? "0 (Write-off)"
                          : `+${Number(m.baseQuantityDelta).toLocaleString()}`}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-ink-secondary">
                        {Number(m.previousBaseQuantity).toLocaleString()} →{" "}
                        {Number(m.newBaseQuantity).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-ink-secondary">
                        {m.reason}
                      </td>
                      <td className="px-4 py-2.5 text-ink-secondary">
                        {m.performedBy?.fullName || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
