import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, RefreshCw, Trash2 } from "lucide-react";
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
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import { inventoryService } from "../../services/inventoryService.js";
import { shopService } from "../../services/shopService.js";
import {
  computeConversionFactor,
  UNIT_OPTIONS,
} from "../../utils/deliveryStatus.js";
import {
  formatPaiseToInr,
  parseRupeesInputToPaise,
} from "../../utils/currency.js";

const createLineKey = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const generateIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `del-${crypto.randomUUID()}`;
  }
  return `del-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export function DeliveryCreatePage() {
  const navigate = useNavigate();
  const [refs, setRefs] = useState({
    loading: true,
    shops: [],
    products: [],
    drivers: [],
    error: null,
  });

  const [shopId, setShopId] = useState("");
  const [deliveryPersonnelId, setDeliveryPersonnelId] = useState("");
  const [lines, setLines] = useState([
    {
      key: createLineKey(),
      inventoryItemId: "",
      requestedQuantity: "1",
      requestedUnit: "TRAYS",
      overrideEnabled: false,
      overridePriceRupees: "",
      priceOverrideReason: "",
    },
  ]);
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey()
  );

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const loadReferenceData = useCallback(async () => {
    setRefs((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [shopRes, prodRes, driverRes] = await Promise.all([
        shopService.listShops({ status: "ACTIVE", limit: 100 }),
        inventoryService.listItems({ isActive: "true", limit: 100 }),
        deliveryService.listAvailablePersonnel({ limit: 100 }),
      ]);
      setRefs({
        loading: false,
        shops: shopRes.shops,
        products: prodRes.items,
        drivers: driverRes.users,
        error: null,
      });
    } catch (error) {
      setRefs((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadReferenceData();
  }, [loadReferenceData]);

  const productMap = useMemo(() => {
    const map = new Map();
    for (const prod of refs.products) {
      map.set(prod.id, prod);
    }
    return map;
  }, [refs.products]);

  const selectedShop = useMemo(
    () => refs.shops.find((s) => s.id === shopId) || null,
    [refs.shops, shopId]
  );

  const selectedDriver = useMemo(
    () => refs.drivers.find((d) => d.id === deliveryPersonnelId) || null,
    [refs.drivers, deliveryPersonnelId]
  );

  const evaluatedLines = useMemo(() => {
    return lines.map((line) => {
      const product = productMap.get(line.inventoryItemId) || null;
      const qtyNum = Number(line.requestedQuantity);
      const validQty = Number.isInteger(qtyNum) && qtyNum >= 1;
      const factor = product
        ? computeConversionFactor(line.requestedUnit, product.packagingConfig)
        : 1;
      const neededEggs = product && validQty ? qtyNum * factor : 0;
      const availableEggs = product ? product.availableBaseEggs : 0;
      const insufficient = product && validQty && neededEggs > availableEggs;

      return {
        ...line,
        product,
        validQty,
        factor,
        neededEggs,
        availableEggs,
        insufficient,
      };
    });
  }, [lines, productMap]);

  const totalNeededEggs = useMemo(
    () => evaluatedLines.reduce((sum, line) => sum + line.neededEggs, 0),
    [evaluatedLines]
  );

  const refreshIdempotency = () => setIdempotencyKey(generateIdempotencyKey());

  const handleLineChange = (key, field, value) => {
    setFormError("");
    refreshIdempotency();
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, [field]: value } : line))
    );
  };

  const handleAddLine = () => {
    setFormError("");
    refreshIdempotency();
    setLines((prev) => [
      ...prev,
      {
        key: createLineKey(),
        inventoryItemId: "",
        requestedQuantity: "1",
        requestedUnit: "TRAYS",
        overrideEnabled: false,
        overridePriceRupees: "",
        priceOverrideReason: "",
      },
    ]);
  };

  const handleRemoveLine = (key) => {
    setFormError("");
    refreshIdempotency();
    setLines((prev) =>
      prev.length > 1 ? prev.filter((line) => line.key !== key) : prev
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    if (!shopId) {
      setFormError("Please select an active destination shop.");
      return;
    }

    if (!deliveryPersonnelId) {
      setFormError("Please select an available delivery personnel account.");
      return;
    }

    const seenProducts = new Set();
    const payloadItems = [];
    for (let i = 0; i < evaluatedLines.length; i += 1) {
      const line = evaluatedLines[i];
      if (!line.inventoryItemId) {
        setFormError(`Line ${i + 1}: Please select an egg product.`);
        return;
      }
      if (seenProducts.has(line.inventoryItemId)) {
        setFormError(
          `Duplicate product selected ("${line.product?.itemName || "item"}"). Combine quantities onto one line.`
        );
        return;
      }
      seenProducts.add(line.inventoryItemId);

      if (!line.validQty) {
        setFormError(
          `Line ${i + 1}: Requested quantity must be a positive whole number.`
        );
        return;
      }
      if (line.insufficient) {
        setFormError(
          `Insufficient available stock for "${line.product.itemName}" (${line.availableEggs.toLocaleString()} eggs available, ${line.neededEggs.toLocaleString()} required).`
        );
        return;
      }

      let overridePricePerEggPaise = null;
      let priceOverrideReason = null;
      if (line.overrideEnabled) {
        const parsedOverride = parseRupeesInputToPaise(line.overridePriceRupees);
        if (Number.isNaN(parsedOverride) || !parsedOverride || parsedOverride < 1) {
          setFormError(
            `Line ${i + 1}: Override price per egg must be a positive INR amount (e.g. 6.25).`
          );
          return;
        }
        const cleanedReason = (line.priceOverrideReason || "").trim();
        if (cleanedReason.length < 3) {
          setFormError(
            `Line ${i + 1}: Price override reason (minimum 3 characters) is required.`
          );
          return;
        }
        overridePricePerEggPaise = parsedOverride;
        priceOverrideReason = cleanedReason;
      }

      payloadItems.push({
        inventoryItemId: line.inventoryItemId,
        requestedQuantity: Number(line.requestedQuantity),
        requestedUnit: line.requestedUnit,
        ...(overridePricePerEggPaise !== null
          ? { overridePricePerEggPaise, priceOverrideReason }
          : {}),
      });
    }

    setSubmitting(true);
    try {
      const created = await deliveryService.createDelivery(
        {
          shopId,
          deliveryPersonnelId,
          items: payloadItems,
          deliveryInstructions: deliveryInstructions.trim(),
          adminNotes: adminNotes.trim(),
        },
        idempotencyKey
      );
      navigate(`/admin/deliveries/${created.id}`, {
        replace: true,
        state: {
          justCreated: `Delivery ${created.deliveryReference} created and inventory reserved atomically.`,
        },
      });
    } catch (error) {
      setFormError(error?.message || "Failed to create delivery order.");
      refreshIdempotency();
    } finally {
      setSubmitting(false);
    }
  };

  if (refs.loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner label="Loading shops, inventory, and available personnel" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Create & Assign Delivery"
        description="Reserve available warehouse egg inventory atomically and assign to one available delivery personnel."
        actions={
          <Link to={ROUTES.ADMIN_DELIVERIES}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Deliveries</span>
            </Button>
          </Link>
        }
      />

      {refs.error && (
        <Alert
          variant="error"
          action={
            <Button size="sm" variant="outline" onClick={loadReferenceData}>
              Retry
            </Button>
          }
        >
          {refs.error.message || "Failed to load delivery form prerequisites."}
        </Alert>
      )}

      {formError && <Alert variant="error">{formError}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>1. Destination Shop</CardTitle>
              <CardDescription>
                Only active registered shops can receive new deliveries.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                label="Shop"
                required
                placeholder="Select active shop..."
                options={refs.shops.map((shop) => ({
                  value: shop.id,
                  label: `${shop.shopName} — ${shop.city} (${shop.phone})`,
                }))}
                value={shopId}
                onChange={(e) => {
                  setShopId(e.target.value);
                  refreshIdempotency();
                  setFormError("");
                }}
              />
              {refs.shops.length === 0 && (
                <Alert variant="warning">
                  No active shops available.{" "}
                  <Link to={ROUTES.ADMIN_SHOPS_CREATE} className="underline">
                    Register a shop first
                  </Link>
                  .
                </Alert>
              )}
              {selectedShop && (
                <div className="rounded-md border border-line bg-surface-subtle p-3 text-xs text-ink-secondary space-y-1">
                  <p className="font-medium text-ink-primary">
                    Owner: {selectedShop.ownerName} · {selectedShop.phone}
                  </p>
                  <p>
                    {[
                      selectedShop.address,
                      selectedShop.area,
                      selectedShop.city,
                      selectedShop.state,
                      selectedShop.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>2. Delivery Personnel</CardTitle>
                <CardDescription>
                  Only approved active personnel with AVAILABLE status are shown (one active delivery at a time).
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={loadReferenceData}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                label="Assign Delivery Personnel"
                required
                placeholder="Select available driver..."
                options={refs.drivers.map((driver) => ({
                  value: driver.id,
                  label: `${driver.fullName} (${driver.phone})`,
                }))}
                value={deliveryPersonnelId}
                onChange={(e) => {
                  setDeliveryPersonnelId(e.target.value);
                  refreshIdempotency();
                  setFormError("");
                }}
              />
              {refs.drivers.length === 0 && (
                <Alert variant="warning">
                  No delivery personnel are currently AVAILABLE. Drivers with active pending or accepted assignments cannot take another order.
                </Alert>
              )}
              {selectedDriver && (
                <div className="flex items-center justify-between rounded-md border border-line bg-surface-subtle p-3 text-xs">
                  <div>
                    <p className="font-medium text-ink-primary">
                      {selectedDriver.fullName}
                    </p>
                    <p className="text-ink-secondary">{selectedDriver.email}</p>
                  </div>
                  <Badge tone="success">{selectedDriver.availabilityStatus}</Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>3. Egg Products & Quantities</CardTitle>
              <CardDescription>
                Quantities convert to canonical individual eggs using each product&apos;s configured packaging ratios. Duplicate product lines are not allowed.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={lines.length >= refs.products.length && refs.products.length > 0}
              onClick={handleAddLine}
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {evaluatedLines.map((line, index) => {
              const takenIds = new Set(
                lines
                  .filter((l) => l.key !== line.key && l.inventoryItemId)
                  .map((l) => l.inventoryItemId)
              );

              const availableOptions = refs.products
                .filter((p) => !takenIds.has(p.id) || p.id === line.inventoryItemId)
                .map((p) => ({
                  value: p.id,
                  label: `${p.itemName} (${p.availableBaseEggs.toLocaleString()} eggs avail.)`,
                }));

              return (
                <div
                  key={line.key}
                  className="rounded-md border border-line bg-surface-subtle p-3 space-y-3"
                >
                  <div className="grid gap-3 md:grid-cols-12 md:items-end">
                    <div className="md:col-span-5">
                      <Select
                        label={`Product #${index + 1}`}
                        required
                        placeholder="Select egg product..."
                        options={availableOptions}
                        value={line.inventoryItemId}
                        onChange={(e) =>
                          handleLineChange(
                            line.key,
                            "inventoryItemId",
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-3">
                      <Select
                        label="Unit"
                        required
                        options={UNIT_OPTIONS}
                        value={line.requestedUnit}
                        onChange={(e) =>
                          handleLineChange(
                            line.key,
                            "requestedUnit",
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-3">
                      <Input
                        label="Quantity"
                        type="number"
                        min={1}
                        step={1}
                        required
                        value={line.requestedQuantity}
                        onChange={(e) =>
                          handleLineChange(
                            line.key,
                            "requestedQuantity",
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={lines.length === 1}
                        aria-label={`Remove line ${index + 1}`}
                        onClick={() => handleRemoveLine(line.key)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {line.product && (
                    <div className="space-y-2 border-t border-line pt-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ink-secondary">
                          Conversion: 1 unit = {line.factor.toLocaleString()} eggs (Tray={line.product.packagingConfig.eggsPerTray}, Box={line.product.packagingConfig.traysPerBox}t, Rack={line.product.packagingConfig.traysPerRack}t) · Catalog price:{" "}
                          <strong className="text-ink-primary">
                            {formatPaiseToInr(line.product.pricePerEggPaise)}
                          </strong>{" "}
                          / egg
                        </span>
                        <span
                          className={
                            line.insufficient
                              ? "font-semibold text-status-error"
                              : "font-medium text-ink-primary"
                          }
                        >
                          Needs {line.neededEggs.toLocaleString()} eggs /{" "}
                          {line.availableEggs.toLocaleString()} available
                          {line.insufficient ? " — INSUFFICIENT STOCK" : ""}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 font-medium text-ink-primary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(line.overrideEnabled)}
                            onChange={(e) =>
                              handleLineChange(
                                line.key,
                                "overrideEnabled",
                                e.target.checked
                              )
                            }
                          />
                          <span>Override catalog price for this delivery line</span>
                        </label>
                      </div>

                      {line.overrideEnabled && (
                        <div className="grid gap-3 pt-1 sm:grid-cols-2">
                          <Input
                            label="Override Price per Egg (₹)"
                            type="text"
                            inputMode="decimal"
                            placeholder="e.g. 6.25"
                            required
                            value={line.overridePriceRupees}
                            onChange={(e) =>
                              handleLineChange(
                                line.key,
                                "overridePriceRupees",
                                e.target.value
                              )
                            }
                          />
                          <Input
                            label="Mandatory Price Override Reason"
                            placeholder="Customer volume discount / contract agreement..."
                            required
                            value={line.priceOverrideReason}
                            onChange={(e) =>
                              handleLineChange(
                                line.key,
                                "priceOverrideReason",
                                e.target.value
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink-primary">
              Total Eggs to Reserve:{" "}
              <strong>{totalNeededEggs.toLocaleString()} individual eggs</strong>
            </span>
            <span className="text-xs text-ink-secondary">
              {lines.length} product line(s)
            </span>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>4. Instructions & Internal Notes</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Textarea
              label="Delivery Instructions (visible to delivery personnel)"
              placeholder="Gate entry instructions, unload timing, contact note..."
              maxLength={1000}
              value={deliveryInstructions}
              onChange={(e) => {
                setDeliveryInstructions(e.target.value);
                refreshIdempotency();
              }}
            />
            <Textarea
              label="Admin Notes (internal)"
              placeholder="Optional warehouse dispatch note..."
              maxLength={1000}
              value={adminNotes}
              onChange={(e) => {
                setAdminNotes(e.target.value);
                refreshIdempotency();
              }}
            />
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-end gap-2">
            <Link to={ROUTES.ADMIN_DELIVERIES}>
              <Button variant="outline" disabled={submitting}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" loading={submitting}>
              Create & Assign Delivery
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
