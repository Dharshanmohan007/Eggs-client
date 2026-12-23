import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { shopService } from "../../services/shopService.js";
import { extractFieldErrors } from "../../utils/authHelpers.js";

export function ShopCreatePage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    shopName: "",
    ownerName: "",
    phone: "",
    alternatePhone: "",
    email: "",
    address: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
    latitude: "",
    longitude: "",
    notes: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = {};
    if (form.shopName.trim().length < 2) {
      errors.shopName = "Shop name must be at least 2 characters.";
    }
    if (form.ownerName.trim().length < 2) {
      errors.ownerName = "Owner name must be at least 2 characters.";
    }
    if (!form.phone.trim()) {
      errors.phone = "Primary phone number is required.";
    }
    if (form.address.trim().length < 4) {
      errors.address = "Address must be at least 4 characters.";
    }
    if (form.city.trim().length < 2) {
      errors.city = "City is required.";
    }
    const hasLat = form.latitude.trim() !== "";
    const hasLng = form.longitude.trim() !== "";
    if (hasLat !== hasLng) {
      errors[hasLat ? "longitude" : "latitude"] =
        "Provide both latitude and longitude together.";
    }

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      const created = await shopService.createShop({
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

      navigate(`/admin/shops/${created.id}`, { replace: true });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(error?.message || "Failed to register shop.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Register New Shop"
        description="Add a customer retail shop. Primary phone numbers are normalized and must be unique."
        actions={
          <Link to={ROUTES.ADMIN_SHOPS}>
            <Button size="sm" variant="outline">
              Back to Shops
            </Button>
          </Link>
        }
      />

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Shop Details</CardTitle>
          <CardDescription>
            GPS coordinates are optional and can be added or updated later.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {submitError && (
              <Alert variant="error" title="Could not save shop">
                {submitError}
              </Alert>
            )}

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
                label="Owner / contact person"
                name="ownerName"
                value={form.ownerName}
                onChange={handleChange}
                error={fieldErrors.ownerName}
                required
              />
              <Input
                label="Primary phone"
                name="phone"
                type="tel"
                placeholder="+919876543210"
                value={form.phone}
                onChange={handleChange}
                error={fieldErrors.phone}
                required
              />
              <Input
                label="Alternate phone (optional)"
                name="alternatePhone"
                type="tel"
                value={form.alternatePhone}
                onChange={handleChange}
                error={fieldErrors.alternatePhone}
              />
              <Input
                label="Email (optional)"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
                containerClassName="sm:col-span-2"
              />
            </div>

            <Textarea
              label="Street address"
              name="address"
              rows={2}
              value={form.address}
              onChange={handleChange}
              error={fieldErrors.address}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Area / locality"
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
                label="Latitude (optional)"
                name="latitude"
                type="number"
                step="any"
                placeholder="e.g. 12.9716"
                value={form.latitude}
                onChange={handleChange}
                error={fieldErrors.latitude}
              />
              <Input
                label="Longitude (optional)"
                name="longitude"
                type="number"
                step="any"
                placeholder="e.g. 77.5946"
                value={form.longitude}
                onChange={handleChange}
                error={fieldErrors.longitude}
              />
            </div>

            <Textarea
              label="Notes (optional)"
              name="notes"
              rows={2}
              value={form.notes}
              onChange={handleChange}
              error={fieldErrors.notes}
            />
          </CardContent>

          <CardFooter>
            <Link to={ROUTES.ADMIN_SHOPS}>
              <Button variant="outline" disabled={submitting}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" loading={submitting}>
              Register Shop
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
