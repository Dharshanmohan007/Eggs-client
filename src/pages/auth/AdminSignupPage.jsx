import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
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
  ROLES,
  extractFieldErrors,
  getDashboardRouteForRole,
  validatePasswordStrength,
} from "../../utils/authHelpers.js";

function SuperAdminInvitePanel() {
  const [inviteEmail, setInviteEmail] = useState("");
  const [expiresInHours, setExpiresInHours] = useState("48");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdInvite, setCreatedInvite] = useState(null);

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!inviteEmail.trim()) {
      setError("Invitee email address is required.");
      return;
    }

    setSubmitting(true);
    setError("");
    setCreatedInvite(null);

    try {
      const invitation = await authService.createAdminInvitation({
        email: inviteEmail.trim(),
        expiresInHours: Number(expiresInHours) || 48,
      });
      setCreatedInvite(invitation);
      setInviteEmail("");
    } catch (err) {
      setError(err?.message || "Failed to generate administrator invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Generate Administrator Invitation</CardTitle>
          <CardDescription>
            Issue a single-use ADMIN invitation token. Invited accounts remain
            pending SUPER_ADMIN approval after registration.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleInviteSubmit} noValidate>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="error" title="Invitation error">
                {error}
              </Alert>
            )}

            {createdInvite && (
              <Alert variant="success" title="Invitation created">
                <div className="mt-1 space-y-1 text-xs">
                  <p>
                    Email:{" "}
                    <span className="font-semibold text-ink-primary">
                      {createdInvite.email}
                    </span>
                  </p>
                  <p className="break-all">
                    Invitation token:{" "}
                    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink-primary">
                      {createdInvite.invitationToken}
                    </code>
                  </p>
                </div>
              </Alert>
            )}

            <Input
              label="Invitee email address"
              type="email"
              placeholder="staff.admin@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />

            <Input
              label="Expires in (hours)"
              type="number"
              min="1"
              max="168"
              value={expiresInHours}
              onChange={(e) => setExpiresInHours(e.target.value)}
              required
            />

            <Button type="submit" fullWidth loading={submitting}>
              Create Admin Invitation
            </Button>
          </CardContent>

          <CardFooter className="justify-between text-xs text-ink-secondary">
            <Link
              to={ROUTES.ADMIN_DASHBOARD}
              className="font-semibold text-ink-primary underline-offset-2 hover:underline"
            >
              Return to Admin Dashboard
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

export function AdminSignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isBootstrapping } = useAuth();

  const [form, setForm] = useState({
    invitationToken: searchParams.get("token") || "",
    fullName: "",
    email: searchParams.get("email") || "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isBootstrapping && user) {
    if (user.role === ROLES.SUPER_ADMIN) {
      return <SuperAdminInvitePanel />;
    }
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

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
    if (!form.invitationToken.trim()) {
      errors.invitationToken = "Administrator invitation token is required.";
    }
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

    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setFieldErrors({});

    try {
      const result = await authService.signupAdmin({
        invitationToken: form.invitationToken.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      navigate(ROUTES.PENDING_APPROVAL, {
        replace: true,
        state: {
          email: result.user?.email || form.email.trim(),
          role: "ADMIN",
          newlyRegistered: true,
        },
      });
    } catch (error) {
      setFieldErrors(extractFieldErrors(error?.details));
      setSubmitError(
        error?.message ||
          "Admin signup failed. Verify your invitation token and email."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Administrator Signup</CardTitle>
          <CardDescription>
            Protected registration for invited administrators. Accounts remain
            pending SUPER_ADMIN approval after registration.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            <Alert variant="info" title="Invitation required">
              Public SUPER_ADMIN creation is disabled. Enter the single-use
              invitation token issued for your email address.
            </Alert>

            {submitError && (
              <Alert variant="error" title="Admin signup rejected">
                {submitError}
              </Alert>
            )}

            <Input
              label="Invitation token"
              name="invitationToken"
              placeholder="Paste administrator invitation token"
              value={form.invitationToken}
              onChange={handleChange}
              error={fieldErrors.invitationToken}
              required
            />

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
                label="Invited email address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="admin.staff@example.com"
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

            <Button type="submit" fullWidth loading={submitting}>
              Complete Admin Registration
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
              to={ROUTES.SIGNUP_DELIVERY}
              className="underline-offset-2 hover:underline"
            >
              Delivery personnel signup
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
