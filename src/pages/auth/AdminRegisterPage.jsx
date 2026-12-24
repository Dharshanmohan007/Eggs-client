import { useState } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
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
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { authService } from "../../services/authService.js";
import {
  extractFieldErrors,
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

export function AdminRegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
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

    const passwordIssue = validatePasswordStrength(form.password);
    if (passwordIssue) {
      errors.password = passwordIssue;
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      await authService.signupAdmin({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      navigate(ROUTES.LOGIN, {
        replace: true,
        state: { justRegisteredEmail: form.email.trim() },
      });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(
        error?.message || "Unable to register administrator account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 text-brand-primary">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Administrator Access
            </span>
          </div>
          <CardTitle>Administrator Registration</CardTitle>
          <CardDescription>
            Create an administrator account for Green Valley Eggs operations. Delivery partner accounts are created inside the Admin Portal.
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
              placeholder="Enter full name"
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
                placeholder="admin@greenvalley.in"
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
              <div className="relative">
                <Input
                  label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  hint="Include uppercase, lowercase, number, and symbol."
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

              <Input
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                error={fieldErrors.confirmPassword}
                required
              />
            </div>

            <Button type="submit" fullWidth loading={submitting}>
              Register Administrator Account
            </Button>
          </CardContent>

          <CardFooter className="justify-center text-xs text-ink-secondary">
            Already have an account?{" "}
            <Link
              to={ROUTES.LOGIN}
              className="ml-1 font-semibold text-brand-primary underline-offset-2 hover:underline"
            >
              Sign in
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
