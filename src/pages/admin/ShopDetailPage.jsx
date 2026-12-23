import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin } from "lucide-react";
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
  Spinner,
  Table,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { shopService } from "../../services/shopService.js";
import { extractFieldErrors } from "../../utils/authHelpers.js";

const toFormValues = (shop) => ({
  shopName: shop.shopName || "",
  ownerName: shop.ownerName || "",
  phone: shop.phone || "",
  alternatePhone: shop.alternatePhone || "",
  email: shop.email || "",
  address: shop.address || "",
  area: shop.area || "",
  city: shop.city || "",
  state: shop.state || "",
  pincode: shop.pincode || "",
  latitude: shop.latitude ?? "",
  longitude: shop.longitude ?? "",
  notes: shop.notes || "",
});

export function ShopDetailPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    shop: null,
    auditLogs: [],
    error: null,
  });
  const [form, setForm] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const loadShop = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await shopService.getShopById(id);
      setState({
        loading: false,
        shop: data.shop,
        auditLogs: data.auditLogs || [],
        error: null,
      });
      setForm(toFormValues(data.shop));
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    shopService
      .getShopById(id)
      .then((data) => {
        if (!active) return;
        setState({
          loading: false,
          shop: data.shop,
          auditLogs: data.auditLogs || [],
          error: null,
        });
        setForm(toFormValues(data.shop));
      })
      .catch((error) => {
        if (!active) return;
        setState((prev) => ({ ...prev, loading: false, error }));
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form || saving) return;

    setSaving(true);
    setFeedback(null);
    setFieldErrors({});

    const hasLat = String(form.latitude).trim() !== "";
    const hasLng = String(form.longitude).trim() !== "";

    try {
      await shopService.updateShop(id, {
        shopName: form.shopName.trim(),
        ownerName: form.ownerName.trim(),
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim(),
        area: form.area.trim() || null,
        city: form.city.trim(),
        state: form.state.trim() || null,
        pincode: form.pincode.trim() || null,
        latitude: hasLat ? Number(form.latitude) : null,
        longitude: hasLng ? Number(form.longitude) : null,
        notes: form.notes.trim() || null,
      });

      setFeedback({ variant: "success", message: "Shop updated successfully." });
      await loadShop();
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to update shop.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!state.shop || togglingStatus) return;
    setTogglingStatus(true);
    setFeedback(null);

    const nextStatus = state.shop.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await shopService.updateShopStatus(id, nextStatus);
      setFeedback({
        variant: "success",
        message: `Shop marked as ${nextStatus}.`,
      });
      await loadShop();
    } catch (error) {
      setFeedback({
        variant: "error",
        message: error?.message || "Failed to update status.",
      });
    } finally {
      setTogglingStatus(false);
    }
  };

  const shop = state.shop;

  const auditColumns = [
    {
      key: "action",
      header: "Action",
      render: (row) => <Badge tone="neutral">{row.action}</Badge>,
    },
    { key: "description", header: "Description" },
    {
      key: "actor",
      header: "Actor",
      render: (row) => row.actor?.fullName || "System",
    },
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => new Date(row.createdAt).toLocaleString(),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={shop ? shop.shopName : "Shop Details"}
        description={shop ? `${shop.ownerName} · ${shop.phone}` : ""}
        actions={
          <div className="flex items-center gap-2">
            {shop && (
              <Button
                size="sm"
                variant={shop.status === "ACTIVE" ? "outline" : "primary"}
                loading={togglingStatus}
                onClick={handleToggleStatus}
              >
                {shop.status === "ACTIVE" ? "Deactivate Shop" : "Activate Shop"}
              </Button>
            )}
            <Link to={ROUTES.ADMIN_SHOPS}>
              <Button size="sm" variant="outline">
                Back to Shops
              </Button>
            </Link>
          </div>
        }
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}

      {state.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" />
        </div>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load shop"
          action={
            <Button size="sm" variant="outline" onClick={loadShop}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {shop && form && (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Edit Shop Profile</CardTitle>
                  <CardDescription>
                    Update contact, address, and optional location coordinates.
                  </CardDescription>
                </div>
                <Badge tone={shop.status === "ACTIVE" ? "success" : "neutral"}>
                  {shop.status}
                </Badge>
              </CardHeader>

              <form onSubmit={handleSave} noValidate>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Shop name"
                      name="shopName"
                      value={form.shopName}
                      onChange={handleChange}
                      error={fieldErrors.shopName}
                      required
                    />
                    <Input
                      label="Owner name"
                      name="ownerName"
                      value={form.ownerName}
                      onChange={handleChange}
                      error={fieldErrors.ownerName}
                      required
                    />
                    <Input
                      label="Primary phone"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      error={fieldErrors.phone}
                      required
                    />
                    <Input
                      label="Alternate phone"
                      name="alternatePhone"
                      value={form.alternatePhone}
                      onChange={handleChange}
                      error={fieldErrors.alternatePhone}
                    />
                    <Input
                      label="Email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      error={fieldErrors.email}
                      containerClassName="sm:col-span-2"
                    />
                  </div>

                  <Textarea
                    label="Address"
                    name="address"
                    rows={2}
                    value={form.address}
                    onChange={handleChange}
                    error={fieldErrors.address}
                    required
                  />

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Input
                      label="Area"
                      name="area"
                      value={form.area}
                      onChange={handleChange}
                      error={fieldErrors.area}
                    />
                    <Input
                      label="City"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      error={fieldErrors.city}
                      required
                    />
                    <Input
                      label="State"
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                      error={fieldErrors.state}
                    />
                    <Input
                      label="Pincode"
                      name="pincode"
                      value={form.pincode}
                      onChange={handleChange}
                      error={fieldErrors.pincode}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Latitude"
                      name="latitude"
                      type="number"
                      step="any"
                      value={form.latitude}
                      onChange={handleChange}
                      error={fieldErrors.latitude}
                    />
                    <Input
                      label="Longitude"
                      name="longitude"
                      type="number"
                      step="any"
                      value={form.longitude}
                      onChange={handleChange}
                      error={fieldErrors.longitude}
                    />
                  </div>

                  <Textarea
                    label="Notes"
                    name="notes"
                    rows={2}
                    value={form.notes}
                    onChange={handleChange}
                    error={fieldErrors.notes}
                  />
                </CardContent>

                <CardFooter>
                  <Button type="submit" loading={saving}>
                    Save Changes
                  </Button>
                </CardFooter>
              </form>
            </Card>

            <div className="space-y-5">
              <Card>
                <CardHeader>
                  <CardTitle>Location & Maps</CardTitle>
                  <CardDescription>
                    External navigation target for upcoming deliveries
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {shop.latitude !== null && shop.longitude !== null ? (
                    <>
                      <p className="text-ink-secondary tabular-nums">
                        Coordinates: {shop.latitude}, {shop.longitude}
                      </p>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${shop.latitude},${shop.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button variant="outline" fullWidth>
                          <MapPin className="h-4 w-4" />
                          Open in Google Maps
                        </Button>
                      </a>
                    </>
                  ) : (
                    <Alert variant="info">
                      No GPS coordinates saved yet. Deliveries can still use
                      the street address.
                    </Alert>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Shop Delivery History</CardTitle>
                  <CardDescription>Phase 4 integration</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ink-secondary">
                    Delivery history for this shop will appear once delivery
                    orders are implemented in Phase 4.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Shop Audit History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table
                columns={auditColumns}
                rows={state.auditLogs}
                keyField="id"
                emptyTitle="No audit history"
                emptyDescription="Actions on this shop will appear here."
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
