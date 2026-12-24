import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Truck } from "lucide-react";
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
  PageHeader,
  Spinner,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatIstDateTime } from "../../utils/deliveryStatus.js";

const AVAILABILITY_TONES = {
  AVAILABLE: "success",
  ASSIGNED: "warning",
  ON_DELIVERY: "info",
  RETURNING: "warning",
  INACTIVE: "neutral",
};

export function DeliveryProfilePage() {
  const [state, setState] = useState({
    loading: true,
    user: null,
    error: null,
  });

  const loadProfile = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const user = await deliveryService.getProfile();
      setState({ loading: false, user, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const user = state.user;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Delivery Partner Profile"
        description="View your authenticated driver profile, current availability state, and account security settings."
      />

      {state.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" label="Loading delivery profile" />
        </div>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load profile"
          action={
            <Button size="sm" variant="outline" onClick={loadProfile}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {user && (
        <Card className="max-w-2xl">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-primary" />
              <CardTitle>{user.fullName}</CardTitle>
            </div>
            <CardDescription>{user.email}</CardDescription>
          </CardHeader>

          <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-ink-secondary">Account Status</p>
              <div className="mt-1">
                <Badge
                  tone={user.accountStatus === "ACTIVE" ? "success" : "warning"}
                >
                  {user.accountStatus}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-xs text-ink-secondary">Availability State</p>
              <div className="mt-1">
                <Badge
                  tone={AVAILABILITY_TONES[user.availabilityStatus] || "neutral"}
                >
                  {user.availabilityStatus}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-xs text-ink-secondary">Phone Number</p>
              <p className="mt-0.5 font-medium text-ink-primary">{user.phone}</p>
            </div>
            <div>
              <p className="text-xs text-ink-secondary">Last Login</p>
              <p className="mt-0.5 text-ink-primary">
                {user.lastLoginAt
                  ? formatIstDateTime(user.lastLoginAt)
                  : "Current session"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-ink-secondary">Address</p>
              <p className="mt-0.5 text-ink-primary">
                {user.address || "Not recorded"}
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap gap-2">
            <Link to={ROUTES.CHANGE_PASSWORD}>
              <Button variant="outline">Change Password</Button>
            </Link>
            <Link to={ROUTES.DELIVERY_ASSIGNMENTS}>
              <Button variant="ghost">View My Deliveries</Button>
            </Link>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
