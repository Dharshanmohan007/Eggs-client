import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Plus, PlusCircle } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  PageHeader,
  Select,
  Table,
  TablePagination,
  Textarea,
} from "../../components/ui/index.js";
import { StockOperationModal } from "../../components/inventory/StockOperationModal.jsx";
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
  generateIdempotencyKey,
  getPreviewFactor,
} from "../../utils/inventoryDisplay.js";

const INITIAL_CREATE_FORM = {
  itemName: "",
  eggType: "",
  grade: "",
  eggsPerTray: "",
  traysPerBox: "",
  traysPerRack: "",
  minimumStockInputQuantity: "0",
  minimumStockInputUnit: "TRAYS",
  pricePerEggRupees: "",
  openingQuantity: "0",
  openingUnit: "TRAYS",
  openingReason: "Initial opening warehouse stock",
  notes: "",
};

export function InventoryListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    lowStockOnly: "",
    isActive: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);

  // Create Product Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [createErrors, setCreateErrors] = useState({});
  const [createSubmitError, setCreateSubmitError] = useState("");
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createRequestKey, setCreateRequestKey] = useState(
    generateIdempotencyKey
  );

  // Stock In / Adjust Modal
  const [stockModal, setStockModal] = useState({
    open: false,
    mode: "stock-in",
    item: null,
  });

  const loadItems = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await inventoryService.listItems({
        search: filters.search || undefined,
        lowStockOnly: filters.lowStockOnly || undefined,
        isActive: filters.isActive || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.items,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filters.search, filters.lowStockOnly, filters.isActive, filters.page]);

  useEffect(() => {
    let active = true;

    inventoryService
      .listItems({
        search: filters.search || undefined,
        lowStockOnly: filters.lowStockOnly || undefined,
        isActive: filters.isActive || undefined,
        page: filters.page,
        limit: 15,
      })
      .then((result) => {
        if (!active) return;
        setState({
          loading: false,
          rows: result.items,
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
  }, [filters.search, filters.lowStockOnly, filters.isActive, filters.page]);

  const openCreateModal = () => {
    setCreateForm(INITIAL_CREATE_FORM);
    setCreateErrors({});
    setCreateSubmitError("");
    setCreateRequestKey(generateIdempotencyKey());
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (createSubmitting) return;

    const errors = {};
    if (createForm.itemName.trim().length < 2) {
      errors.itemName = "Product name is required.";
    }
    if (createForm.eggType.trim().length < 2) {
      errors.eggType = "Egg type is required.";
    }
    if (Number(createForm.eggsPerTray) < 1 || !Number.isInteger(Number(createForm.eggsPerTray))) {
      errors.eggsPerTray = "Enter a positive integer.";
    }
    if (Number(createForm.traysPerBox) < 1 || !Number.isInteger(Number(createForm.traysPerBox))) {
      errors.traysPerBox = "Enter a positive integer.";
    }
    if (Number(createForm.traysPerRack) < 1 || !Number.isInteger(Number(createForm.traysPerRack))) {
      errors.traysPerRack = "Enter a positive integer.";
    }
    const minThreshold = Number(createForm.minimumStockInputQuantity);
    if (!Number.isInteger(minThreshold) || minThreshold < 0) {
      errors.minimumStockInputQuantity = "Enter a non-negative integer.";
    }
    const openQty = Number(createForm.openingQuantity);
    if (!Number.isInteger(openQty) || openQty < 0) {
      errors.openingQuantity = "Enter a non-negative integer.";
    }
    const parsedPrice = parseRupeesInputToPaise(createForm.pricePerEggRupees);
    if (
      createForm.pricePerEggRupees.trim() &&
      (Number.isNaN(parsedPrice) || parsedPrice < 1)
    ) {
      setCreateSubmitError(
        "Catalog price per egg must be a positive INR amount with up to 2 decimal places (e.g. 6.50)."
      );
      return;
    }
    if (Object.keys(errors).length) {
      setCreateErrors(errors);
      return;
    }

    setCreateSubmitting(true);
    setCreateSubmitError("");
    setCreateErrors({});

    const openingQty = Number(createForm.openingQuantity || 0);

    try {
      await inventoryService.createItem({
        itemName: createForm.itemName.trim(),
        eggType: createForm.eggType.trim(),
        grade: createForm.grade.trim() || null,
        packagingConfig: {
          eggsPerTray: Number(createForm.eggsPerTray),
          traysPerBox: Number(createForm.traysPerBox),
          traysPerRack: Number(createForm.traysPerRack),
        },
        minimumStockInputQuantity: Number(
          createForm.minimumStockInputQuantity || 0
        ),
        minimumStockInputUnit: createForm.minimumStockInputUnit,
        ...(parsedPrice !== null ? { pricePerEggPaise: parsedPrice } : {}),
        notes: createForm.notes.trim() || null,
        ...(openingQty > 0
          ? {
              openingStock: {
                quantity: openingQty,
                unit: createForm.openingUnit,
                reason:
                  createForm.openingReason.trim() || "Initial opening stock",
              },
            }
          : {}),
        idempotencyKey: createRequestKey,
      });

      setCreateOpen(false);
      setFeedback({
        variant: "success",
        message: `Created inventory product "${createForm.itemName.trim()}".`,
      });
      await loadItems();
    } catch (error) {
      setCreateErrors(extractFieldErrors(error?.details));
      setCreateSubmitError(error?.message || "Failed to create product.");
    } finally {
      setCreateSubmitting(false);
    }
  };

  const openStockModal = (mode, item) => {
    setStockModal({
      open: true,
      mode,
      item,
    });
  };

  const columns = [
    {
      key: "itemName",
      header: "Product",
      render: (row) => (
        <div>
          <Link
            to={`/admin/inventory/${row.id}`}
            className="font-medium text-ink-primary hover:underline"
          >
            {row.itemName}
          </Link>
          <p className="text-xs text-ink-secondary">
            {[row.eggType, row.grade].filter(Boolean).join(" · ")}
          </p>
        </div>
      ),
    },
    {
      key: "availableBaseEggs",
      header: "Available (Base Eggs)",
      align: "right",
      render: (row) => (
        <div className="text-right">
          <span className="font-semibold tabular-nums">
            {formatInt(row.availableBaseEggs)} eggs
          </span>
          <p className="text-xs text-ink-secondary tabular-nums">
            {formatInt(row.equivalents?.available?.fullTrays)} trays ·{" "}
            {formatInt(row.equivalents?.available?.fullBoxes)} boxes ·{" "}
            {formatInt(row.equivalents?.available?.fullRacks)} racks
          </p>
        </div>
      ),
    },
    {
      key: "reservedBaseEggs",
      header: "Reserved",
      align: "right",
      render: (row) => `${formatInt(row.reservedBaseEggs)} eggs`,
    },
    {
      key: "minimumStockBaseEggs",
      header: "Min Threshold",
      align: "right",
      render: (row) => (
        <div className="text-right">
          <span className="tabular-nums">
            {formatInt(row.minimumStockBaseEggs)} eggs
          </span>
          <p className="text-xs text-ink-secondary">
            {row.minimumStockConfig?.inputQuantity}{" "}
            {row.minimumStockConfig?.inputUnit}
          </p>
        </div>
      ),
    },
    {
      key: "pricePerEggPaise",
      header: "Catalog Price / Egg",
      align: "right",
      render: (row) => (
        <span className="font-medium tabular-nums">
          {formatPaiseToInr(row.pricePerEggPaise)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={row.isActive ? "success" : "neutral"}>
            {row.isActive ? "ACTIVE" : "INACTIVE"}
          </Badge>
          {row.isLowStock && <Badge tone="warning">LOW STOCK</Badge>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button
            size="sm"
            disabled={!row.isActive}
            onClick={() => openStockModal("stock-in", row)}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Add Stock
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!row.isActive}
            onClick={() => openStockModal("adjust", row)}
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            Adjust
          </Button>
          <Link to={`/admin/inventory/${row.id}`}>
            <Button size="sm" variant="outline">
              Ledger
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  const createPreviewFactor = getPreviewFactor(
    createForm,
    createForm.openingUnit
  );
  const createPreviewEggs =
    createPreviewFactor * Number(createForm.openingQuantity || 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Inventory"
        description="Unified individual-egg stock pools per product with configurable packaging conversions and append-only movement ledger."
        actions={
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Egg Product
          </Button>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      <Card>
        <CardContent className="py-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters((prev) => ({
                ...prev,
                search: searchInput.trim(),
                page: 1,
              }));
            }}
            className="grid gap-3 md:grid-cols-4"
          >
            <Input
              placeholder="Search product, egg type, or grade..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select
              value={filters.lowStockOnly}
              options={[
                { value: "", label: "All Stock Levels" },
                { value: "true", label: "Low Stock Only" },
              ]}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  lowStockOnly: e.target.value,
                  page: 1,
                }))
              }
            />
            <Select
              value={filters.isActive}
              options={[
                { value: "", label: "All Products" },
                { value: "true", label: "Active Only" },
                { value: "false", label: "Inactive Only" },
              ]}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  isActive: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(filters.search || filters.lowStockOnly || filters.isActive) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      search: "",
                      lowStockOnly: "",
                      isActive: "",
                      page: 1,
                    });
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Table
        columns={columns}
        rows={state.rows}
        keyField="id"
        loading={state.loading}
        error={state.error}
        onRetry={loadItems}
        emptyTitle="No egg products configured"
        emptyDescription="Create an egg product with its packaging ratios to begin tracking warehouse stock."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />

      {/* Create Egg Product Modal */}
      <Modal
        open={createOpen}
        onClose={() => !createSubmitting && setCreateOpen(false)}
        title="Add Inventory Product"
        description="Configure egg product details, packaging conversion ratios, and optional opening stock."
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <Button
              variant="outline"
              disabled={createSubmitting}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={createSubmitting}
              onClick={handleCreateSubmit}
            >
              Create Product
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createSubmitError && (
            <Alert variant="error">{createSubmitError}</Alert>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Product name"
              placeholder="e.g. White Eggs (Large)"
              value={createForm.itemName}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, itemName: e.target.value }))
              }
              error={createErrors.itemName}
              required
            />
            <Input
              label="Egg type"
              placeholder="e.g. White / Brown / Country"
              value={createForm.eggType}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, eggType: e.target.value }))
              }
              error={createErrors.eggType}
              required
            />
            <Input
              label="Grade / size (optional)"
              placeholder="e.g. Small / Medium / Large"
              value={createForm.grade}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, grade: e.target.value }))
              }
              error={createErrors.grade}
            />
          </div>

          <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Packaging Conversion Ratios (Positive Integers)
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Eggs per tray"
                type="number"
                min="1"
                step="1"
                value={createForm.eggsPerTray}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, eggsPerTray: e.target.value }))
                }
                error={createErrors.eggsPerTray}
                required
              />
              <Input
                label="Trays per box"
                type="number"
                min="1"
                step="1"
                value={createForm.traysPerBox}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, traysPerBox: e.target.value }))
                }
                error={createErrors.traysPerBox}
                required
              />
              <Input
                label="Trays per rack"
                type="number"
                min="1"
                step="1"
                value={createForm.traysPerRack}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, traysPerRack: e.target.value }))
                }
                error={createErrors.traysPerRack}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Minimum stock threshold"
              type="number"
              min="0"
              step="1"
              value={createForm.minimumStockInputQuantity}
              onChange={(e) =>
                setCreateForm((p) => ({
                  ...p,
                  minimumStockInputQuantity: e.target.value,
                }))
              }
            />
            <Select
              label="Threshold unit"
              options={INVENTORY_UNIT_OPTIONS}
              value={createForm.minimumStockInputUnit}
              onChange={(e) =>
                setCreateForm((p) => ({
                  ...p,
                  minimumStockInputUnit: e.target.value,
                }))
              }
            />
          </div>

          <Input
            label="Catalog Price per Individual Egg in ₹ (optional, e.g. 6.50)"
            type="text"
            inputMode="decimal"
            placeholder="Leave blank if unpriced; enter e.g. 6.50"
            value={createForm.pricePerEggRupees}
            onChange={(e) =>
              setCreateForm((p) => ({
                ...p,
                pricePerEggRupees: e.target.value,
              }))
            }
          />
          {createForm.pricePerEggRupees.trim() && (
            <p className="text-xs text-ink-secondary">
              Stored integer:{" "}
              {Number.isInteger(
                parseRupeesInputToPaise(createForm.pricePerEggRupees)
              )
                ? `${parseRupeesInputToPaise(createForm.pricePerEggRupees)} paise (${formatPaiseToInr(
                    parseRupeesInputToPaise(createForm.pricePerEggRupees)
                  )})`
                : "Invalid format (use up to 2 decimal places)"}
            </p>
          )}

          <div className="rounded-md border border-line bg-surface-subtle p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Opening Stock (Optional — creates OPENING_STOCK movement)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Opening quantity"
                type="number"
                min="0"
                step="1"
                value={createForm.openingQuantity}
                onChange={(e) =>
                  setCreateForm((p) => ({
                    ...p,
                    openingQuantity: e.target.value,
                  }))
                }
              />
              <Select
                label="Opening unit"
                options={INVENTORY_UNIT_OPTIONS}
                value={createForm.openingUnit}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, openingUnit: e.target.value }))
                }
              />
            </div>
            {createPreviewFactor > 0 && Number(createForm.openingQuantity) > 0 && (
              <p className="text-xs text-ink-secondary tabular-nums">
                Converts to{" "}
                <strong className="text-ink-primary">
                  {formatInt(createPreviewEggs)} individual eggs
                </strong>{" "}
                ({formatInt(createPreviewFactor)} eggs per{" "}
                {createForm.openingUnit})
              </p>
            )}
          </div>

          <Textarea
            label="Notes (optional)"
            rows={2}
            value={createForm.notes}
            onChange={(e) =>
              setCreateForm((p) => ({ ...p, notes: e.target.value }))
            }
          />
        </form>
      </Modal>

      {/* Stock In / Adjustment Modal */}
      <StockOperationModal
        open={stockModal.open}
        mode={stockModal.mode}
        item={stockModal.item}
        onClose={() => setStockModal((prev) => ({ ...prev, open: false }))}
        onSuccess={async (message) => {
          setFeedback({ variant: "success", message });
          await loadItems();
        }}
      />
    </div>
  );
}
