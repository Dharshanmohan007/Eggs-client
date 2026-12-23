import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

export function ForcePasswordChangePage() {
  const navigate = useNavigate();
  const { user, changePassword, logout } = useAuth();

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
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
    if (!form.currentPassword) {
      errors.currentPassword = "Current password is required.";
    }
    const pwdError = validatePasswordStrength(form.newPassword);
    if (pwdError) {
      errors.newPassword = pwdError;
    }
    if (form.currentPassword && form.currentPassword === form.newPassword) {
      errors.newPassword = "New password must differ from current password.";
    }
    if (form.newPassword !== form.confirmPassword) {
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
      const updatedUser = await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword,
      });

      navigate(getDashboardRouteForRole(updatedUser.role), { replace: true });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(error?.message || "Unable to update password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Change Password Required</CardTitle>
          <CardDescription>
            {user?.mustChangePassword
              ? "Initial seeded accounts must update their temporary password before continuing."
              : "Update your account password."}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {user?.mustChangePassword && (
              <Alert variant="warning" title="First-login security requirement">
                Signed in as{" "}
                <strong className="text-ink-primary">{user.email}</strong>. Set
                a private password to unlock portal access.
              </Alert>
            )}

            {submitError && (
              <Alert variant="error" title="Password update failed">
                {submitError}
              </Alert>
            )}

            <Input
              label="Current password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={handleChange}
              error={fieldErrors.currentPassword}
              required
            />

            <Input
              label="New password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              hint="Minimum 8 characters with uppercase, lowercase, number, and symbol."
              value={form.newPassword}
              onChange={handleChange}
              error={fieldErrors.newPassword}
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
              Update Password & Continue
            </Button>
          </CardContent>

          <CardFooter className="justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
            >
              Sign out
            </Button>
            {!user?.mustChangePassword && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  navigate(getDashboardRouteForRole(user?.role), {
                    replace: true,
                  })
                }
              >
                Cancel
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
