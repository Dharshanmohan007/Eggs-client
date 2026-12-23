import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  PageHeader,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.js";

export function AdminProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Administrator Profile"
        description="View your authenticated account information and update your password."
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{user?.fullName || "Administrator"}</CardTitle>
          <CardDescription>{user?.email}</CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-ink-secondary">Role</p>
            <div className="mt-1">
              <Badge tone="neutral">{user?.role}</Badge>
            </div>
          </div>
          <div>
            <p className="text-xs text-ink-secondary">Account Status</p>
            <div className="mt-1">
              <Badge tone="success">{user?.accountStatus}</Badge>
            </div>
          </div>
          <div>
            <p className="text-xs text-ink-secondary">Phone Number</p>
            <p className="mt-0.5 font-medium text-ink-primary">{user?.phone}</p>
          </div>
          <div>
            <p className="text-xs text-ink-secondary">Last Login</p>
            <p className="mt-0.5 text-ink-primary">
              {user?.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleString()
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
    </div>
  );
}
