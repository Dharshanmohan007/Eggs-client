import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
import { useAuth } from "../../hooks/useAuth.js";
import {
  extractFieldErrors,
  getDashboardRouteForRole,
} from "../../utils/authHelpers.js";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const registeredEmail = location.state?.justRegisteredEmail || "";

  const [form, setForm] = useState(() => ({
    email: registeredEmail,
    password: "",
    rememberMe: false,
  }));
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
    if (submitError) {
      setSubmitError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const errors = {};
    if (!form.email.trim()) {
      errors.email = "Email address is required.";
    }
    if (!form.password) {
      errors.password = "Password is required.";
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
        rememberMe: form.rememberMe,
      });

      if (user.mustChangePassword) {
        navigate(ROUTES.CHANGE_PASSWORD, { replace: true });
        return;
      }

      navigate(getDashboardRouteForRole(user.role), { replace: true });
    } catch (error) {
      if (error?.code === "ACCOUNT_PENDING_APPROVAL") {
        navigate(ROUTES.PENDING_APPROVAL, {
          state: { email: form.email.trim(), fromLogin: true },
        });
        return;
      }
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(
        error?.message || "Unable to sign in. Please verify your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Sign in with your administrator, delivery personnel, or shopkeeper
            account.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {registeredEmail && (
              <Alert variant="success" title="Registration complete">
                Administrator account registered for{" "}
                <strong className="text-ink-primary">{registeredEmail}</strong>. Sign in below.
              </Alert>
            )}
            {submitError && (
              <Alert variant="error" title="Sign in failed">
                {submitError}
              </Alert>
            )}

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={handleChange}
              error={fieldErrors.email}
              required
            />

            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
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

            <div className="flex items-center justify-between gap-2 text-sm">
              <label className="flex items-center gap-2 text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={form.rememberMe}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-line-strong"
                />
                <span>Remember me</span>
              </label>

              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="font-medium text-ink-primary underline-offset-2 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" fullWidth loading={submitting}>
              Sign In
            </Button>
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-2 text-center text-xs text-ink-secondary">
            <div>
              New administrator?{" "}
              <Link
                to={ROUTES.SIGNUP_ADMIN}
                className="font-semibold text-brand-primary underline-offset-2 hover:underline"
              >
                Register admin account
              </Link>
            </div>
            <p className="text-[11px] text-ink-muted">
              Delivery personnel sign in with administrator-created credentials;
              shopkeepers sign in after activating their one-time setup link.
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
