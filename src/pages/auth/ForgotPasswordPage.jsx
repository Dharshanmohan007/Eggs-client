import { useState } from "react";
import { Link } from "react-router-dom";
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

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccessMessage("");

    try {
      const message = await authService.forgotPassword({
        email: email.trim(),
      });
      setSuccessMessage(message);
    } catch (err) {
      setError(err?.message || "Unable to process password reset request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>
            Enter your registered email address to request a password reset.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="error" title="Request failed">
                {error}
              </Alert>
            )}

            {successMessage && (
              <Alert variant="success" title="Request submitted">
                {successMessage}
              </Alert>
            )}

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Button type="submit" fullWidth loading={submitting}>
              Request Password Reset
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
              to={ROUTES.RESET_PASSWORD}
              className="underline-offset-2 hover:underline"
            >
              Have a reset token?
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
