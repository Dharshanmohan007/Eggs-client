export const DELIVERY_STATUS_OPTIONS = [
  { value: "", label: "All Lifecycle Statuses" },
  { value: "ASSIGNED", label: "ASSIGNED" },
  { value: "CREATED", label: "CREATED (Awaiting Reassignment)" },
  { value: "ACCEPTED", label: "ACCEPTED (Awaiting Dispatch)" },
  { value: "DISPATCHED", label: "DISPATCHED" },
  { value: "IN_TRANSIT", label: "IN_TRANSIT" },
  { value: "REACHED_SHOP", label: "REACHED_SHOP" },
  { value: "RECONCILED", label: "RECONCILED" },
  { value: "COMPLETED", label: "COMPLETED" },
  { value: "CANCELLED", label: "CANCELLED" },
];

export const DELIVERY_PAYMENT_STATUS_OPTIONS = [
  { value: "UNPAID", label: "UNPAID" },
  { value: "PENDING_VERIFICATION", label: "PENDING_VERIFICATION" },
  { value: "PARTIALLY_PAID", label: "PARTIALLY_PAID" },
  { value: "PAID", label: "PAID" },
  { value: "REJECTED", label: "REJECTED" },
  { value: "NOT_APPLICABLE", label: "NOT_APPLICABLE" },
];

export const RETURN_STATUS_OPTIONS = [
  { value: "", label: "All Return Statuses" },
  { value: "PENDING_RETURN", label: "PENDING_RETURN" },
  { value: "SUBMITTED", label: "SUBMITTED" },
  { value: "RETURNED_FOR_CORRECTION", label: "RETURNED_FOR_CORRECTION" },
  { value: "RESUBMITTED", label: "RESUBMITTED" },
  { value: "CONFIRMED", label: "CONFIRMED" },
  { value: "NOT_REQUIRED", label: "NOT_REQUIRED" },
];

export const RECONCILIATION_STATUS_OPTIONS = [
  { value: "", label: "All Reconciliation Statuses" },
  { value: "SUBMITTED", label: "SUBMITTED" },
  { value: "RESUBMITTED", label: "RESUBMITTED" },
  { value: "RETURNED_FOR_CORRECTION", label: "RETURNED_FOR_CORRECTION" },
  { value: "APPROVED", label: "APPROVED" },
  { value: "REJECTED", label: "REJECTED" },
];

export const PAYMENT_METHOD_OPTIONS = [
  { value: "UPI", label: "UPI Transfer" },
  { value: "CASH", label: "Cash Collection" },
];

export const PAYMENT_VERIFICATION_OPTIONS = [
  { value: "", label: "All Verification Statuses" },
  { value: "PENDING_VERIFICATION", label: "PENDING_VERIFICATION" },
  { value: "VERIFIED", label: "VERIFIED" },
  { value: "REJECTED", label: "REJECTED" },
];

export const ASSIGNMENT_STATUS_OPTIONS = [
  { value: "", label: "All Assignment Statuses" },
  { value: "PENDING_ACCEPTANCE", label: "PENDING ACCEPTANCE" },
  { value: "ACCEPTED", label: "ACCEPTED" },
  { value: "REJECTED", label: "REJECTED" },
  { value: "EXPIRED", label: "EXPIRED" },
  { value: "UNASSIGNED", label: "UNASSIGNED" },
];

export const UNIT_LABELS = {
  INDIVIDUAL_EGGS: "Individual eggs",
  TRAYS: "Trays",
  BOXES: "Boxes",
  RACKS: "Racks",
};

export const UNIT_OPTIONS = [
  { value: "INDIVIDUAL_EGGS", label: "Individual eggs" },
  { value: "TRAYS", label: "Trays" },
  { value: "BOXES", label: "Boxes" },
  { value: "RACKS", label: "Racks" },
];

export const getDeliveryStatusTone = (status) => {
  switch (status) {
    case "ACCEPTED":
    case "REACHED_SHOP":
    case "RECONCILED":
    case "COMPLETED":
      return "success";
    case "ASSIGNED":
    case "DISPATCHED":
      return "info";
    case "CREATED":
    case "IN_TRANSIT":
      return "warning";
    case "CANCELLED":
      return "error";
    default:
      return "neutral";
  }
};

export const getReconciliationStatusTone = (status) => {
  switch (status) {
    case "APPROVED":
      return "success";
    case "SUBMITTED":
    case "RESUBMITTED":
      return "info";
    case "RETURNED_FOR_CORRECTION":
      return "warning";
    case "REJECTED":
      return "error";
    default:
      return "neutral";
  }
};

export const getPaymentVerificationTone = (status) => {
  switch (status) {
    case "VERIFIED":
      return "success";
    case "PENDING_VERIFICATION":
      return "warning";
    case "REJECTED":
      return "error";
    default:
      return "neutral";
  }
};

export const getDeliveryPaymentStatusTone = (status) => {
  switch (status) {
    case "PAID":
      return "success";
    case "PARTIALLY_PAID":
      return "info";
    case "PENDING_VERIFICATION":
      return "warning";
    case "REJECTED":
      return "error";
    default:
      return "neutral";
  }
};

export const getReturnStatusTone = (status) => {
  switch (status) {
    case "CONFIRMED":
    case "NOT_REQUIRED":
      return "success";
    case "SUBMITTED":
    case "RESUBMITTED":
      return "info";
    case "PENDING_RETURN":
    case "RETURNED_FOR_CORRECTION":
      return "warning";
    default:
      return "neutral";
  }
};

export const getAssignmentStatusTone = (status, isOverdue = false) => {
  if (isOverdue && status === "PENDING_ACCEPTANCE") return "error";
  switch (status) {
    case "ACCEPTED":
      return "success";
    case "PENDING_ACCEPTANCE":
      return "warning";
    case "REJECTED":
    case "EXPIRED":
      return "error";
    default:
      return "neutral";
  }
};

export const getReservationStatusTone = (status) => {
  switch (status) {
    case "RESERVED":
      return "info";
    case "DISPATCHED":
      return "success";
    case "RELEASED":
      return "neutral";
    default:
      return "neutral";
  }
};

export const buildGoogleMapsUrl = (shopSnapshot) => {
  if (!shopSnapshot) return null;
  if (
    typeof shopSnapshot.latitude === "number" &&
    typeof shopSnapshot.longitude === "number"
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      `${shopSnapshot.latitude},${shopSnapshot.longitude}`
    )}`;
  }

  const addressQuery = [
    shopSnapshot.shopName,
    shopSnapshot.address,
    shopSnapshot.area,
    shopSnapshot.city,
    shopSnapshot.state,
    shopSnapshot.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  if (!addressQuery) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    addressQuery
  )}`;
};

export const generateActionIdempotencyKey = (prefix = "action") => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const formatUnitQuantity = (qty, unit) => {
  const unitLabel = UNIT_LABELS[unit] || unit;
  return `${Number(qty).toLocaleString()} ${unitLabel}`;
};

export const formatDateTime = (isoString) => {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
};

export const formatIstDateTime = (isoString) => {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d)} IST`;
};

export const computeConversionFactor = (unit, packagingConfig) => {
  if (!packagingConfig) return 1;
  const { eggsPerTray = 1, traysPerBox = 1, traysPerRack = 1 } = packagingConfig;
  switch (unit) {
    case "INDIVIDUAL_EGGS":
      return 1;
    case "TRAYS":
      return eggsPerTray;
    case "BOXES":
      return eggsPerTray * traysPerBox;
    case "RACKS":
      return eggsPerTray * traysPerRack;
    default:
      return 1;
  }
};
