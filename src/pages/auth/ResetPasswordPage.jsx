import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    token: searchParams.get("token") || "",
    password: "",
    confirmPassword: "",
  });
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
      errors.token = "Reset token is required.";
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
      const message = await authService.resetPassword({
        token: form.token.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccessMessage(message);
      setForm({ token: "", password: "", confirmPassword: "" });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(error?.message || "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Reset Password</CardTitle>
          <CardDescription>
            Enter your reset token and choose a strong new password.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {submitError && (
              <Alert variant="error" title="Reset failed">
                {submitError}
              </Alert>
            )}

            {successMessage ? (
              <Alert variant="success" title="Password updated">
                <p>{successMessage}</p>
                <Link to={ROUTES.LOGIN} className="mt-3 block">
                  <Button fullWidth>Proceed to Sign In</Button>
                </Link>
              </Alert>
            ) : (
              <>
                <Input
                  label="Reset token"
                  name="token"
                  placeholder="Paste your password reset token"
                  value={form.token}
                  onChange={handleChange}
                  error={fieldErrors.token}
                  required
                />

                <Input
                  label="New password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  hint="Minimum 8 characters with uppercase, lowercase, number, and symbol."
                  value={form.password}
                  onChange={handleChange}
                  error={fieldErrors.password}
                  required
                />

                <Input
                  label="Confirm new password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={fieldErrors.confirmPassword}
                  required
                />

                <Button type="submit" fullWidth loading={submitting}>
                  Reset Password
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
