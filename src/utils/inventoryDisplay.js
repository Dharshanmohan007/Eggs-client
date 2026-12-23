export const INVENTORY_UNIT_OPTIONS = [
  { value: "INDIVIDUAL_EGGS", label: "Individual Eggs" },
  { value: "TRAYS", label: "Trays" },
  { value: "BOXES", label: "Boxes" },
  { value: "RACKS", label: "Racks" },
];

export const STOCK_IN_REASON_CATEGORIES = [
  { value: "SUPPLIER_RECEIPT", label: "Supplier Receipt" },
  { value: "PRODUCTION_INFLOW", label: "Production Inflow" },
  { value: "OTHER", label: "Other" },
];

export const ADJUSTMENT_REASON_CATEGORIES = [
  { value: "COUNT_CORRECTION", label: "Physical Count Correction" },
  { value: "BREAKAGE_DAMAGE", label: "Breakage / Damage" },
  { value: "SPOILAGE", label: "Spoilage / Wastage" },
  { value: "OTHER", label: "Other" },
];

export const formatInt = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

export const getPreviewFactor = (packagingConfig, unit) => {
  const eggsPerTray = Number(packagingConfig?.eggsPerTray || 0);
  const traysPerBox = Number(packagingConfig?.traysPerBox || 0);
  const traysPerRack = Number(packagingConfig?.traysPerRack || 0);

  if (unit === "INDIVIDUAL_EGGS") return 1;
  if (unit === "TRAYS") return eggsPerTray;
  if (unit === "BOXES") return eggsPerTray * traysPerBox;
  if (unit === "RACKS") return eggsPerTray * traysPerRack;
  return 0;
};

export const generateIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};
