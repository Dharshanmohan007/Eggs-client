import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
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
import { authService } from "../../services/authService.js";
import {
  extractFieldErrors,
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

export function ActivateAccountPage() {
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const tokenFromUrl = searchParams.get("token") || "";

  const [form, setForm] = useState({
    token: tokenFromUrl,
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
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
    if (!form.token.trim()) {
      errors.token = "Activation token is required.";
    }
    const pwdError = validatePasswordStrength(form.password);
    if (pwdError) {
      errors.password = pwdError;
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
      const message = await authService.activateAccount({
        token: form.token.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setUser(null);
      setSuccessMessage(message);
      setForm({ token: "", password: "", confirmPassword: "" });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(
        error?.message ||
          "Activation link is invalid or expired. Ask an administrator to reissue a new activation link."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-brand-primary mb-1">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Shopkeeper Onboarding
            </span>
          </div>
          <CardTitle>Activate Your Shopkeeper Account</CardTitle>
          <CardDescription>
            Set your private password using your single-use 24-hour setup link to unlock the Green Valley Eggs Shopkeeper Portal.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {submitError && (
              <Alert variant="error" title="Activation failed">
                {submitError}
              </Alert>
            )}

            {successMessage ? (
              <Alert variant="success" title="Account activated">
                <p>{successMessage}</p>
                <Link to={ROUTES.LOGIN} className="mt-3 block">
                  <Button fullWidth>Proceed to Sign In</Button>
                </Link>
              </Alert>
            ) : (
              <>
                {!tokenFromUrl && (
                  <Alert variant="info">
                    Open the full activation link shared by your administrator, or paste the setup token below.
                  </Alert>
                )}

                {!tokenFromUrl && (
                  <Input
                    label="Activation token"
                    name="token"
                    placeholder="Paste your one-time activation token"
                    value={form.token}
                    onChange={handleChange}
                    error={fieldErrors.token}
                    required
                  />
                )}

                <div className="relative">
                  <Input
                    label="Create password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    hint="Minimum 8 characters with uppercase, lowercase, number, and symbol."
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
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={fieldErrors.confirmPassword}
                  required
                />

                <Button type="submit" fullWidth loading={submitting}>
                  Activate Account &amp; Set Password
                </Button>
              </>
            )}
          </CardContent>

          <CardFooter className="justify-center text-xs text-ink-secondary">
            <Link
              to={ROUTES.LOGIN}
              className="font-semibold text-ink-primary underline-offset-2 hover:underline"
            >
              Back to Sign In
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
