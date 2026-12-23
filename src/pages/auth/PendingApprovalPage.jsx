import { Clock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";

export function PendingApprovalPage() {
  const location = useLocation();
  const state = location.state || {};

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-line bg-surface-subtle text-ink-primary">
              <Clock className="h-4 w-4" />
            </span>
            <Badge tone="warning">PENDING APPROVAL</Badge>
          </div>
          <CardTitle>Account Awaiting Approval</CardTitle>
          <CardDescription>
            Your account cannot access operational tools until approved by an
            administrator.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert
            variant="info"
            title={
              state.newlyRegistered
                ? "Registration received"
                : "Approval still required"
            }
          >
            {state.email ? (
              <span>
                Account <strong className="text-ink-primary">{state.email}</strong>{" "}
                is currently marked as <strong>PENDING_APPROVAL</strong>.
              </span>
            ) : (
              "Your account is currently awaiting administrator review."
            )}
          </Alert>

          <p className="text-sm text-ink-secondary">
            Administrators have been notified of your request. Once approved,
            sign in using your email and password on the login page.
          </p>
        </CardContent>

        <CardFooter className="justify-between">
          <Link to={ROUTES.LOGIN} className="w-full">
            <Button fullWidth>Return to Sign In</Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
