import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import {
  Alert,
  Button,
  Input,
  Modal,
  Textarea,
} from "../ui/index.js";
import { adminUsersService } from "../../services/adminUsersService.js";
import {
  ROLES,
  extractFieldErrors,
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

const generateTempPassword = () => {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*?";
  const all = upper + lower + digits + symbols;

  const pick = (chars, byte) => chars[byte % chars.length];
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);

  const chars = [
    pick(upper, bytes[0]),
    pick(lower, bytes[1]),
    pick(digits, bytes[2]),
    pick(symbols, bytes[3]),
  ];
  for (let i = 4; i < 12; i += 1) {
    chars.push(pick(all, bytes[i]));
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = bytes[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
};

function CreateUserCredentialModalInner({ role, onClose, onCreated }) {
  const isDelivery = role === ROLES.DELIVERY_PERSONNEL;
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    mustChangePassword: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (submitError) setSubmitError("");
  };

  const handleGeneratePassword = () => {
    const generated = generateTempPassword();
    setForm((prev) => ({ ...prev, password: generated }));
    setShowPassword(true);
    setFieldErrors((prev) => ({ ...prev, password: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }
    if (!form.email.trim()) {
      errors.email = "Email address is required.";
    }
    if (!form.phone.trim()) {
      errors.phone = "Phone number is required.";
    }
    const pwdIssue = validatePasswordStrength(form.password);
    if (pwdIssue) {
      errors.password = pwdIssue;
    }

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      const created = await adminUsersService.createUser({
        role,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        address: isDelivery ? form.address.trim() : "",
        mustChangePassword: form.mustChangePassword,
      });

      onCreated({
        user: created,
        temporaryPassword: form.password,
      });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(error?.message || "Unable to create user credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title={
        isDelivery
          ? "Create Delivery Personnel Credentials"
          : "Add Administrator Account"
      }
      description={
        isDelivery
          ? "Creates an immediately ACTIVE and AVAILABLE delivery partner login."
          : "Creates a full-access ADMIN account immediately ready to sign in."
      }
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="create-user-credential-form"
            loading={submitting}
          >
            {isDelivery ? "Create Delivery Account" : "Create Admin Account"}
          </Button>
        </>
      }
    >
      <form
        id="create-user-credential-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {submitError && <Alert variant="error">{submitError}</Alert>}

        <Input
          label="Full Name"
          name="fullName"
          placeholder={isDelivery ? "Karthik R" : "Operations Admin"}
          value={form.fullName}
          onChange={handleChange}
          error={fieldErrors.fullName}
          required
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={handleChange}
            error={fieldErrors.email}
            required
          />
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            placeholder="+919876543210"
            value={form.phone}
            onChange={handleChange}
            error={fieldErrors.phone}
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-end gap-2">
            <div className="relative flex-1">
              <Input
                label="Initial Password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, upper, lower, digit, symbol"
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-8 right-2.5 rounded p-1 text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <Button
              type="button"
              size="md"
              variant="outline"
              onClick={handleGeneratePassword}
              className="mb-0.5 shrink-0"
            >
              <KeyRound className="h-4 w-4" />
              <span>Generate</span>
            </Button>
          </div>
        </div>

        {isDelivery && (
          <Textarea
            label="Address (optional)"
            name="address"
            rows={2}
            placeholder="Street, area, city"
            value={form.address}
            onChange={handleChange}
            error={fieldErrors.address}
          />
        )}

        <label className="flex items-center gap-2 text-sm text-ink-primary cursor-pointer">
          <input
            type="checkbox"
            name="mustChangePassword"
            checked={form.mustChangePassword}
            onChange={handleChange}
            className="h-4 w-4 rounded border-line-strong accent-brand-primary"
          />
          <span>Require password change on first login</span>
        </label>
      </form>
    </Modal>
  );
}

export function CreateUserCredentialModal({
  open,
  role = ROLES.DELIVERY_PERSONNEL,
  onClose,
  onCreated,
}) {
  if (!open) return null;

  return (
    <CreateUserCredentialModalInner
      key={role}
      role={role}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}
