import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowDownUp, PlusCircle } from "lucide-react";
import { StockOperationModal } from "../../components/inventory/StockOperationModal.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  Select,
  Spinner,
  Table,
  TablePagination,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { inventoryService } from "../../services/inventoryService.js";
import { extractFieldErrors } from "../../utils/authHelpers.js";
import {
  formatPaiseInputValue,
  formatPaiseToInr,
  parseRupeesInputToPaise,
} from "../../utils/currency.js";
import {
  INVENTORY_UNIT_OPTIONS,
  formatInt,
} from "../../utils/inventoryDisplay.js";

const toMetaForm = (item) => ({
  itemName: item.itemName || "",
  eggType: item.eggType || "",
  grade: item.grade || "",
  eggsPerTray: String(item.packagingConfig?.eggsPerTray || ""),
  traysPerBox: String(item.packagingConfig?.traysPerBox || ""),
  traysPerRack: String(item.packagingConfig?.traysPerRack || ""),
  minimumStockInputQuantity: String(
    item.minimumStockConfig?.inputQuantity ?? 0
  ),
  minimumStockInputUnit:
    item.minimumStockConfig?.inputUnit || "INDIVIDUAL_EGGS",
  pricePerEggRupees: formatPaiseInputValue(item.pricePerEggPaise),
  isActive: Boolean(item.isActive),
  notes: item.notes || "",
});

export function InventoryDetailPage() {
  const { id } = useParams();
  const [itemState, setItemState] = useState({
    loading: true,
    item: null,
    error: null,
  });
  const [movementsState, setMovementsState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [movementFilter, setMovementFilter] = useState({
    movementType: "",
    page: 1,
  });
  const [metaForm, setMetaForm] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [stockModal, setStockModal] = useState({ open: false, mode: "stock-in" });

  const loadItem = useCallback(async () => {
    setItemState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const item = await inventoryService.getItemById(id);
      setItemState({ loading: false, item, error: null });
      setMetaForm(toMetaForm(item));
    } catch (error) {
      setItemState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  const loadMovements = useCallback(async () => {
    setMovementsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await inventoryService.listMovements(id, {
        movementType: movementFilter.movementType || undefined,
        page: movementFilter.page,
        limit: 15,
      });
      setMovementsState({
        loading: false,
        rows: result.movements,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setMovementsState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id, movementFilter.movementType, movementFilter.page]);

  useEffect(() => {
    let active = true;

    inventoryService
      .getItemById(id)
      .then((item) => {
        if (!active) return;
        setItemState({ loading: false, item, error: null });
        setMetaForm(toMetaForm(item));
      })
      .catch((error) => {
        if (!active) return;
        setItemState((prev) => ({ ...prev, loading: false, error }));
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;

    inventoryService
      .listMovements(id, {
        movementType: movementFilter.movementType || undefined,
        page: movementFilter.page,
        limit: 15,
      })
      .then((result) => {
        if (!active) return;
        setMovementsState({
          loading: false,
          rows: result.movements,
          pagination: result.pagination,
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setMovementsState((prev) => ({ ...prev, loading: false, error }));
      });

    return () => {
      active = false;
    };
  }, [id, movementFilter.movementType, movementFilter.page]);

  const handleMetaSave = async (e) => {
    e.preventDefault();
    if (!metaForm || saving) return;

    setSaving(true);
    setFeedback(null);
    setFieldErrors({});

    try {
      const parsedPrice = parseRupeesInputToPaise(metaForm.pricePerEggRupees);
      if (
        metaForm.pricePerEggRupees.trim() &&
        (Number.isNaN(parsedPrice) || parsedPrice < 1)
      ) {
        setFeedback({
          variant: "error",
          message:
            "Catalog price per egg must be a positive INR amount with up to 2 decimal places (e.g. 6.50).",
        });
        setSaving(false);
        return;
      }

      const updated = await inventoryService.updateMetadata(id, {
        itemName: metaForm.itemName.trim(),
        eggType: metaForm.eggType.trim(),
        grade: metaForm.grade.trim() || null,
        packagingConfig: {
          eggsPerTray: Number(metaForm.eggsPerTray),
          traysPerBox: Number(metaForm.traysPerBox),
          traysPerRack: Number(metaForm.traysPerRack),
        },
        minimumStockInputQuantity: Number(metaForm.minimumStockInputQuantity),
        minimumStockInputUnit: metaForm.minimumStockInputUnit,
        pricePerEggPaise: parsedPrice,
        isActive: metaForm.isActive,
        notes: metaForm.notes.trim() || null,
      });

      setItemState({ loading: false, item: updated, error: null });
      setMetaForm(toMetaForm(updated));
      setFeedback({
        variant: "success",
        message:
          "Product configuration updated. Existing stock and historical movement snapshots remain unchanged.",
      });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to update product configuration.",
      });
    } finally {
      setSaving(false);
    }
  };

  const item = itemState.item;

  const movementColumns = [
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => new Date(row.createdAt).toLocaleString(),
    },
    {
      key: "movementType",
      header: "Type",
      render: (row) => (
        <div className="space-y-1">
          <Badge tone="neutral">{row.movementType}</Badge>
          {row.deliveryReference && row.referenceId && (
            <div>
              <Link
                to={`/admin/deliveries/${row.referenceId}`}
                className="text-xs font-medium text-ink-primary underline"
              >
                {row.deliveryReference}
              </Link>
            </div>
          )}
        </div>
      ),
    },
    {
      key: "entered",
      header: "Entered Qty",
      render: (row) =>
        `${formatInt(row.enteredQuantity)} ${row.enteredUnit} (×${formatInt(
          row.conversionFactorUsed
        )} eggs)`,
    },
    {
      key: "baseQuantityDelta",
      header: "Base Delta",
      align: "right",
      render: (row) => {
        if (
          row.movementType === "RETURN_DAMAGE_WRITE_OFF" ||
          row.movementType === "RETURN_SHORTAGE_WRITE_OFF"
        ) {
          return (
            <span className="text-xs text-status-warning">
              Write-off: {formatInt(row.affectedBaseEggs ?? row.enteredQuantity)}{" "}
              eggs (0 delta)
            </span>
          );
        }
        return `${row.baseQuantityDelta > 0 ? "+" : ""}${formatInt(
          row.baseQuantityDelta
        )} eggs`;
      },
    },
    {
      key: "balance",
      header: "Balance (Before → After)",
      align: "right",
      render: (row) =>
        `${formatInt(row.previousBaseQuantity)} → ${formatInt(
          row.newBaseQuantity
        )}`,
    },
    { key: "reason", header: "Reason" },
    {
      key: "performedBy",
      header: "Performed By",
      render: (row) => row.performedBy?.fullName || "System",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={item ? item.itemName : "Inventory Product Ledger"}
        description={
          item
            ? `${[item.eggType, item.grade].filter(Boolean).join(" · ")} · Canonical unit: INDIVIDUAL_EGGS`
            : ""
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {item && item.isActive && (
              <>
                <Button
                  size="sm"
                  onClick={() => setStockModal({ open: true, mode: "stock-in" })}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add Stock
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStockModal({ open: true, mode: "adjust" })}
                >
                  <ArrowDownUp className="h-3.5 w-3.5" />
                  Adjust Stock
                </Button>
              </>
            )}
            <Link to={ROUTES.ADMIN_INVENTORY}>
              <Button size="sm" variant="outline">
                Back to Inventory
              </Button>
            </Link>
          </div>
        }
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}

      {itemState.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" />
        </div>
      )}

      {itemState.error && (
        <Alert
          variant="error"
          title="Unable to load inventory product"
          action={
            <Button size="sm" variant="outline" onClick={loadItem}>
              Retry
            </Button>
          }
        >
          {itemState.error.message}
        </Alert>
      )}

      {item && metaForm && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="py-4">
                <p className="text-xs text-ink-secondary uppercase">
                  Total Physical Stock
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {formatInt(item.totalBaseEggs)} eggs
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs text-ink-secondary uppercase">
                  Available Stock
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {formatInt(item.availableBaseEggs)} eggs
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs text-ink-secondary uppercase">
                  Reserved Stock
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {formatInt(item.reservedBaseEggs)} eggs
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-xs text-ink-secondary uppercase">
                  Current Equivalents
                </p>
                <p className="mt-1 text-sm font-medium text-ink-primary tabular-nums">
                  {formatInt(item.equivalents.available.fullTrays)} trays ·{" "}
                  {formatInt(item.equivalents.available.fullBoxes)} boxes ·{" "}
                  {formatInt(item.equivalents.available.fullRacks)} racks
                </p>
                <p className="text-xs text-ink-secondary tabular-nums">
                  1 tray={item.packagingConfig.eggsPerTray} · 1 box=
                  {item.equivalents.available.eggsPerBox} · 1 rack=
                  {item.equivalents.available.eggsPerRack}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Product & Packaging Configuration</CardTitle>
              <CardDescription>
                Updating packaging ratios applies only to future transactions;
                existing stock and historical snapshots are preserved.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleMetaSave} noValidate>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Product name"
                    value={metaForm.itemName}
                    onChange={(e) =>
                      setMetaForm((p) => ({ ...p, itemName: e.target.value }))
                    }
                    error={fieldErrors.itemName}
                    required
                  />
                  <Input
                    label="Egg type"
                    value={metaForm.eggType}
                    onChange={(e) =>
                      setMetaForm((p) => ({ ...p, eggType: e.target.value }))
                    }
                    error={fieldErrors.eggType}
                    required
                  />
                  <Input
                    label="Grade"
                    value={metaForm.grade}
                    onChange={(e) =>
                      setMetaForm((p) => ({ ...p, grade: e.target.value }))
                    }
                    error={fieldErrors.grade}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Eggs per tray"
                    type="number"
                    min="1"
                    step="1"
                    value={metaForm.eggsPerTray}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        eggsPerTray: e.target.value,
                      }))
                    }
                    required
                  />
                  <Input
                    label="Trays per box"
                    type="number"
                    min="1"
                    step="1"
                    value={metaForm.traysPerBox}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        traysPerBox: e.target.value,
                      }))
                    }
                    required
                  />
                  <Input
                    label="Trays per rack"
                    type="number"
                    min="1"
                    step="1"
                    value={metaForm.traysPerRack}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        traysPerRack: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Minimum stock threshold"
                    type="number"
                    min="0"
                    step="1"
                    value={metaForm.minimumStockInputQuantity}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        minimumStockInputQuantity: e.target.value,
                      }))
                    }
                    required
                  />
                  <Select
                    label="Threshold unit"
                    options={INVENTORY_UNIT_OPTIONS}
                    value={metaForm.minimumStockInputUnit}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        minimumStockInputUnit: e.target.value,
                      }))
                    }
                  />
                  <Select
                    label="Product status"
                    options={[
                      { value: "true", label: "ACTIVE" },
                      { value: "false", label: "INACTIVE" },
                    ]}
                    value={String(metaForm.isActive)}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        isActive: e.target.value === "true",
                      }))
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Catalog Price per Individual Egg (₹)"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 6.50 (leave empty to unset)"
                    value={metaForm.pricePerEggRupees}
                    onChange={(e) =>
                      setMetaForm((p) => ({
                        ...p,
                        pricePerEggRupees: e.target.value,
                      }))
                    }
                  />
                  <div className="flex items-end pb-2 text-xs text-ink-secondary">
                    {metaForm.pricePerEggRupees.trim() ? (
                      Number.isInteger(
                        parseRupeesInputToPaise(metaForm.pricePerEggRupees)
                      ) ? (
                        <span>
                          Catalog integer rate:{" "}
                          <strong className="text-ink-primary">
                            {parseRupeesInputToPaise(metaForm.pricePerEggRupees)}{" "}
                            paise (
                            {formatPaiseToInr(
                              parseRupeesInputToPaise(metaForm.pricePerEggRupees)
                            )}
                            )
                          </strong>{" "}
                          — changes only apply to new deliveries.
                        </span>
                      ) : (
                        <span className="text-status-error">
                          Invalid amount format (use up to 2 decimal places)
                        </span>
                      )
                    ) : (
                      <span>No catalog price currently configured.</span>
                    )}
                  </div>
                </div>

                <Textarea
                  label="Notes"
                  rows={2}
                  value={metaForm.notes}
                  onChange={(e) =>
                    setMetaForm((p) => ({ ...p, notes: e.target.value }))
                  }
                />
              </CardContent>
              <CardFooter>
                <Button type="submit" loading={saving}>
                  Save Configuration
                </Button>
              </CardFooter>
            </form>
          </Card>

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Inventory Movement Ledger</CardTitle>
                <CardDescription>
                  Append-only history with exact conversion factor snapshots
                </CardDescription>
              </div>
              <div className="w-full sm:w-56">
                <Select
                  value={movementFilter.movementType}
                  options={[
                    { value: "", label: "All Movement Types" },
                    { value: "OPENING_STOCK", label: "OPENING_STOCK" },
                    { value: "STOCK_IN", label: "STOCK_IN" },
                    { value: "STOCK_ADJUSTMENT", label: "STOCK_ADJUSTMENT" },
                    { value: "STOCK_RESERVED", label: "STOCK_RESERVED" },
                    { value: "STOCK_RELEASED", label: "STOCK_RELEASED" },
                    { value: "STOCK_DISPATCHED", label: "STOCK_DISPATCHED" },
                    { value: "RETURN_IN", label: "RETURN_IN" },
                    {
                      value: "RETURN_DAMAGE_WRITE_OFF",
                      label: "RETURN_DAMAGE_WRITE_OFF",
                    },
                    {
                      value: "RETURN_SHORTAGE_WRITE_OFF",
                      label: "RETURN_SHORTAGE_WRITE_OFF",
                    },
                  ]}
                  onChange={(e) =>
                    setMovementFilter({
                      movementType: e.target.value,
                      page: 1,
                    })
                  }
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table
                columns={movementColumns}
                rows={movementsState.rows}
                keyField="id"
                loading={movementsState.loading}
                error={movementsState.error}
                onRetry={loadMovements}
                emptyTitle="No stock movements yet"
                emptyDescription="Opening stock, additions, and adjustments will appear here."
              />
              <TablePagination
                page={movementsState.pagination.page}
                totalPages={movementsState.pagination.totalPages}
                totalItems={movementsState.pagination.totalItems}
                onPageChange={(nextPage) =>
                  setMovementFilter((prev) => ({ ...prev, page: nextPage }))
                }
              />
            </CardContent>
          </Card>

          <StockOperationModal
            open={stockModal.open}
            mode={stockModal.mode}
            item={item}
            onClose={() => setStockModal((prev) => ({ ...prev, open: false }))}
            onSuccess={async (message) => {
              setFeedback({ variant: "success", message });
              await Promise.all([loadItem(), loadMovements()]);
            }}
          />
        </>
      )}
    </div>
  );
}
