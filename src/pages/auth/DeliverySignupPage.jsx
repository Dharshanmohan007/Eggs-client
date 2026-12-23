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
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { authService } from "../../services/authService.js";
import {
  extractFieldErrors,
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

export function DeliverySignupPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    address: "",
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
    if (submitError) {
      setSubmitError("");
    }
  };

  const validateForm = () => {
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
    const pwdError = validatePasswordStrength(form.password);
    if (pwdError) {
      errors.password = pwdError;
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = validateForm();
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      const result = await authService.signupDelivery({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        address: form.address.trim(),
      });

      navigate(ROUTES.PENDING_APPROVAL, {
        replace: true,
        state: {
          email: result.user?.email || form.email.trim(),
          role: "DELIVERY_PERSONNEL",
          newlyRegistered: true,
        },
      });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(
        error?.message || "Registration failed. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Delivery Personnel Signup</CardTitle>
          <CardDescription>
            Register for a delivery account. Administrator approval is required
            before signing in.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {submitError && (
              <Alert variant="error" title="Registration failed">
                {submitError}
              </Alert>
            )}

            <Input
              label="Full name"
              name="fullName"
              autoComplete="name"
              placeholder="Enter your full name"
              value={form.fullName}
              onChange={handleChange}
              error={fieldErrors.fullName}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="driver@example.com"
                value={form.email}
                onChange={handleChange}
                error={fieldErrors.email}
                required
              />

              <Input
                label="Phone number"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+919000000000"
                value={form.phone}
                onChange={handleChange}
                error={fieldErrors.phone}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                hint="Include uppercase, lowercase, number, and symbol."
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password}
                required
              />

              <Input
                label="Confirm password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={fieldErrors.confirmPassword}
                required
              />
            </div>

            <Textarea
              label="Address (optional)"
              name="address"
              rows={2}
              placeholder="Street, area, city"
              value={form.address}
              onChange={handleChange}
              error={fieldErrors.address}
            />

            <Button type="submit" fullWidth loading={submitting}>
              Submit Registration
            </Button>
          </CardContent>

          <CardFooter className="justify-between text-xs text-ink-secondary">
            <Link
              to={ROUTES.LOGIN}
              className="font-semibold text-ink-primary underline-offset-2 hover:underline"
            >
              Back to Sign In
            </Link>
            <Link
              to={ROUTES.SIGNUP}
              className="underline-offset-2 hover:underline"
            >
              Change account type
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
