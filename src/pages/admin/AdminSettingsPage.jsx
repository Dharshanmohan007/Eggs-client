import { useCallback, useEffect, useState } from "react";
import { Copy, ShieldCheck, UserPlus } from "lucide-react";
import { CreateUserCredentialModal } from "../../components/admin/CreateUserCredentialModal.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
  Table,
  Textarea,
} from "../../components/ui/index.js";
import { useAuth } from "../../hooks/useAuth.js";
import { adminUsersService } from "../../services/adminUsersService.js";
import { ROLES } from "../../utils/authHelpers.js";

const STATUS_BADGE_TONE = {
  ACTIVE: "success",
  PENDING_APPROVAL: "warning",
  SUSPENDED: "error",
  REJECTED: "neutral",
};

export function AdminSettingsPage() {
  const { user: currentUser } = useAuth();
  const [adminState, setAdminState] = useState({
    loading: true,
    rows: [],
    error: null,
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [issuedCredentials, setIssuedCredentials] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [actionModal, setActionModal] = useState({
    open: false,
    type: null,
    targetUser: null,
    reason: "",
    error: "",
    submitting: false,
  });

  const loadAdmins = useCallback(async () => {
    setAdminState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [superRes, adminRes] = await Promise.all([
        adminUsersService.listUsers({ role: ROLES.SUPER_ADMIN, limit: 50 }),
        adminUsersService.listUsers({ role: ROLES.ADMIN, limit: 50 }),
      ]);
      const combined = [...(superRes.users || []), ...(adminRes.users || [])];
      setAdminState({ loading: false, rows: combined, error: null });
    } catch (error) {
      setAdminState((prev) => ({ ...prev, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const handleConfirmAction = async () => {
    const { type, targetUser, reason } = actionModal;
    if (!targetUser || actionModal.submitting) return;
    if (type === "suspend" && reason.trim().length < 3) {
      setActionModal((prev) => ({
        ...prev,
        error: "Suspension reason must be at least 3 characters.",
      }));
      return;
    }

    setActionModal((prev) => ({ ...prev, submitting: true, error: "" }));
    try {
      if (type === "suspend") {
        await adminUsersService.suspendUser(targetUser.id, reason.trim());
        setFeedback({
          variant: "warning",
          message: `Suspended administrator ${targetUser.fullName}.`,
        });
      } else {
        await adminUsersService.reactivateUser(targetUser.id, reason.trim());
        setFeedback({
          variant: "success",
          message: `Reactivated administrator ${targetUser.fullName}.`,
        });
      }
      setActionModal({
        open: false,
        type: null,
        targetUser: null,
        reason: "",
        error: "",
        submitting: false,
      });
      await loadAdmins();
    } catch (error) {
      setActionModal((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Failed to update administrator status.",
      }));
    }
  };

  const columns = [
    {
      key: "fullName",
      header: "Administrator",
      render: (row) => (
        <div>
          <p className="font-medium text-ink-primary">{row.fullName}</p>
          <p className="text-xs text-ink-secondary">{row.email}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone" },
    {
      key: "role",
      header: "Role",
      render: (row) => (
        <Badge tone={row.role === ROLES.SUPER_ADMIN ? "info" : "neutral"}>
          {row.role === ROLES.SUPER_ADMIN ? "Primary Admin" : "Admin"}
        </Badge>
      ),
    },
    {
      key: "accountStatus",
      header: "Status",
      render: (row) => (
        <Badge tone={STATUS_BADGE_TONE[row.accountStatus] || "neutral"}>
          {row.accountStatus}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => {
        const isPrimaryOrSelf =
          row.role === ROLES.SUPER_ADMIN || row.id === currentUser?.id;
        if (isPrimaryOrSelf) {
          return (
            <span className="text-xs text-ink-muted">Protected</span>
          );
        }
        return row.accountStatus === "ACTIVE" ? (
          <Button
            size="sm"
            variant="danger"
            onClick={() =>
              setActionModal({
                open: true,
                type: "suspend",
                targetUser: row,
                reason: "",
                error: "",
                submitting: false,
              })
            }
          >
            Suspend
          </Button>
        ) : row.accountStatus === "SUSPENDED" ? (
          <Button
            size="sm"
            variant="success"
            onClick={() =>
              setActionModal({
                open: true,
                type: "reactivate",
                targetUser: row,
                reason: "",
                error: "",
                submitting: false,
              })
            }
          >
            Reactivate
          </Button>
        ) : null;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users & Access (Admin Settings)"
        description="Manage full-access administrators and review core system policies."
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={() => setCreateOpen(true)}
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Admin</span>
          </Button>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {issuedCredentials && (
        <Alert
          variant="success"
          title={`Administrator credentials created for ${issuedCredentials.user.fullName}`}
          action={
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigator.clipboard?.writeText(
                    `Email: ${issuedCredentials.user.email}\nPassword: ${issuedCredentials.temporaryPassword}`
                  )
                }
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIssuedCredentials(null)}
              >
                Dismiss
              </Button>
            </div>
          }
        >
          <div className="mt-1 space-y-0.5 text-xs">
            <p>
              Email:{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink-primary">
                {issuedCredentials.user.email}
              </code>{" "}
              · Initial Password:{" "}
              <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink-primary">
                {issuedCredentials.temporaryPassword}
              </code>
            </p>
            <p>
              Save or share this initial password now; it is not stored or displayed in plaintext afterwards.
            </p>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-primary" />
            <CardTitle>Administrator Accounts</CardTitle>
          </div>
          <CardDescription>
            Every active administrator has full access to manage warehouse inventory, shops, delivery credentials, reconciliations, and payment verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table
            columns={columns}
            rows={adminState.rows}
            keyField="id"
            loading={adminState.loading}
            error={adminState.error}
            onRetry={loadAdmins}
            emptyTitle="No administrator accounts found"
            emptyDescription="Create an administrator account using the Add Admin button."
            className="border-0 rounded-none"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System Policies &amp; Operational Defaults</CardTitle>
          <CardDescription>
            Verified backend, billing, and design system configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Inventory Base Unit</p>
            <div className="mt-1">
              <Badge tone="info">INDIVIDUAL_EGGS</Badge>
            </div>
          </div>
          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Currency &amp; Billing</p>
            <div className="mt-1">
              <Badge tone="success">INR (₹ Paise Integers)</Badge>
            </div>
          </div>
          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Brand Theme Palette</p>
            <div className="mt-1">
              <Badge tone="success">Green Valley Active</Badge>
            </div>
          </div>
          <div className="rounded-md border border-line bg-surface-subtle p-3">
            <p className="text-xs text-ink-secondary">Outbound Email / SMTP</p>
            <div className="mt-1">
              <Badge tone="neutral">Not configured yet</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <CreateUserCredentialModal
        open={createOpen}
        role={ROLES.ADMIN}
        onClose={() => setCreateOpen(false)}
        onCreated={({ user, temporaryPassword }) => {
          setCreateOpen(false);
          setIssuedCredentials({ user, temporaryPassword });
          setFeedback({
            variant: "success",
            message: `Administrator account created and activated for ${user.fullName}.`,
          });
          void loadAdmins();
        }}
      />

      <Modal
        open={actionModal.open}
        onClose={() =>
          !actionModal.submitting &&
          setActionModal({
            open: false,
            type: null,
            targetUser: null,
            reason: "",
            error: "",
            submitting: false,
          })
        }
        title={
          actionModal.type === "suspend"
            ? "Suspend Administrator"
            : "Reactivate Administrator"
        }
        description={
          actionModal.targetUser
            ? `${actionModal.targetUser.fullName} (${actionModal.targetUser.email})`
            : ""
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={actionModal.submitting}
              onClick={() =>
                setActionModal((prev) => ({ ...prev, open: false }))
              }
            >
              Cancel
            </Button>
            <Button
              variant={actionModal.type === "suspend" ? "danger" : "success"}
              loading={actionModal.submitting}
              onClick={handleConfirmAction}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {actionModal.error && (
            <Alert variant="error">{actionModal.error}</Alert>
          )}
          <Textarea
            label={
              actionModal.type === "suspend"
                ? "Mandatory Suspension Reason"
                : "Reason (optional)"
            }
            required={actionModal.type === "suspend"}
            placeholder="Record an audit reason..."
            value={actionModal.reason}
            onChange={(e) =>
              setActionModal((prev) => ({ ...prev, reason: e.target.value }))
            }
          />
        </div>
      </Modal>
    </div>
  );
}
