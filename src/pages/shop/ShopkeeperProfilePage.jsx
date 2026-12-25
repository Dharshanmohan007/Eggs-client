import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Store, UserCheck } from "lucide-react";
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
import { shopkeeperService } from "../../services/shopkeeperService.js";
import { formatIstDateTime } from "../../utils/deliveryStatus.js";

const ACCOUNT_STATUS_TONES = {
  ACTIVE: "success",
  PENDING_APPROVAL: "warning",
  SUSPENDED: "error",
  REJECTED: "neutral",
};

export function ShopkeeperProfilePage() {
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  const loadProfile = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await shopkeeperService.getProfile();
      setState({ loading: false, data, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const user = state.data?.user;
  const shop = state.data?.shop;
  const statusInfo = state.data?.shopStatusInfo;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shopkeeper &amp; Shop Profile"
        description="View your linked retail shop details, account status, and security controls."
      />

      {statusInfo?.isInactive && statusInfo.readOnlyNotice && (
        <Alert variant="warning" title="Shop Currently Inactive">
          {statusInfo.readOnlyNotice}
        </Alert>
      )}

      {state.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" label="Loading shopkeeper profile" />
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

      {user && shop && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-brand-primary" />
                <CardTitle>{user.fullName}</CardTitle>
              </div>
              <CardDescription>{user.email}</CardDescription>
            </CardHeader>

            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-secondary">Role</p>
                <div className="mt-1">
                  <Badge tone="neutral">{user.role}</Badge>
                </div>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Account Status</p>
                <div className="mt-1">
                  <Badge
                    tone={ACCOUNT_STATUS_TONES[user.accountStatus] || "neutral"}
                  >
                    {user.accountStatus}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Phone Number</p>
                <p className="mt-0.5 font-medium text-ink-primary">
                  {user.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Activated At</p>
                <p className="mt-0.5 text-ink-primary">
                  {user.activatedAt ? formatIstDateTime(user.activatedAt) : "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-ink-secondary">Last Login</p>
                <p className="mt-0.5 text-ink-primary">
                  {user.lastLoginAt
                    ? formatIstDateTime(user.lastLoginAt)
                    : "Current session"}
                </p>
              </div>
            </CardContent>

            <CardFooter>
              <Link to={ROUTES.CHANGE_PASSWORD}>
                <Button variant="outline">Change Password</Button>
              </Link>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-brand-primary" />
                <div>
                  <CardTitle>{shop.shopName}</CardTitle>
                  <CardDescription>
                    Linked retail shop details (managed by administrator)
                  </CardDescription>
                </div>
              </div>
              <Badge tone={shop.status === "ACTIVE" ? "success" : "warning"}>
                {shop.status}
              </Badge>
            </CardHeader>

            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-secondary">Shop Owner Name</p>
                <p className="mt-0.5 font-medium text-ink-primary">
                  {shop.ownerName}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Primary Phone</p>
                <p className="mt-0.5 font-medium text-ink-primary">
                  {shop.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Shop Email</p>
                <p className="mt-0.5 text-ink-primary">{shop.email || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Alternate Phone</p>
                <p className="mt-0.5 text-ink-primary">
                  {shop.alternatePhone || "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-ink-secondary">Address</p>
                <p className="mt-0.5 text-ink-primary">
                  {[
                    shop.address,
                    shop.area,
                    shop.city,
                    shop.state,
                    shop.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
