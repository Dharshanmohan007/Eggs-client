import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.js";
import { ROLES } from "../../utils/authHelpers.js";

export function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Configuration & Status"
        description="Active operational defaults and administration utilities."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active Foundation Policies</CardTitle>
            <CardDescription>
              Verified backend & design configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-ink-secondary">Inventory Base Unit</span>
              <Badge tone="neutral">INDIVIDUAL_EGGS</Badge>
            </div>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <span className="text-ink-secondary">Brand Theme Palette</span>
              <Badge tone="warning">Pending poster extraction</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Outbound Email / SMTP</span>
              <Badge tone="neutral">Not configured yet</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Administrator Access Controls</CardTitle>
            <CardDescription>
              Privileged account creation and invitation workflow
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {user?.role === ROLES.SUPER_ADMIN ? (
              <>
                <Alert variant="info">
                  As SUPER_ADMIN, you can issue single-use administrator
                  invitations for new staff accounts.
                </Alert>
                <Link to={ROUTES.SIGNUP_ADMIN} className="block">
                  <Button variant="outline">
                    Open Admin Invitation Generator
                  </Button>
                </Link>
              </>
            ) : (
              <Alert variant="info">
                Only SUPER_ADMIN accounts can issue administrator invitations.
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
