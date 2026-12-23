import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
  Spinner,
  Table,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { adminUsersService } from "../../services/adminUsersService.js";

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString() : "—";

export function DeliveryPersonnelDetailPage() {
  const { id } = useParams();
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [modalState, setModalState] = useState({
    open: false,
    type: null,
    reason: "",
    error: "",
    submitting: false,
  });

  const loadDetail = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await adminUsersService.getUserById(id);
      setState({ loading: false, data, error: null });
    } catch (error) {
      setState({ loading: false, data: null, error });
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    adminUsersService
      .getUserById(id)
      .then((data) => {
        if (active) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, data: null, error });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAction = async () => {
    const { type, reason, submitting } = modalState;
    if (submitting) return;

    if ((type === "reject" || type === "suspend") && reason.trim().length < 3) {
      setModalState((prev) => ({
        ...prev,
        error: "Reason must be at least 3 characters.",
      }));
      return;
    }

    setModalState((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      if (type === "approve") await adminUsersService.approveUser(id);
      if (type === "reject") await adminUsersService.rejectUser(id, reason.trim());
      if (type === "suspend") await adminUsersService.suspendUser(id, reason.trim());
      if (type === "reactivate")
        await adminUsersService.reactivateUser(id, reason.trim());

      setFeedback({
        variant: "success",
        message: "Account status updated successfully.",
      });
      setModalState({
        open: false,
        type: null,
        reason: "",
        error: "",
        submitting: false,
      });
      await loadDetail();
    } catch (error) {
      setModalState((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Failed to update account status.",
      }));
    }
  };

  const user = state.data?.user;
  const auditLogs = state.data?.auditLogs || [];

  const auditColumns = [
    {
      key: "action",
      header: "Action",
      render: (row) => <Badge tone="neutral">{row.action}</Badge>,
    },
    { key: "description", header: "Description" },
    {
      key: "actor",
      header: "Actor",
      render: (row) => row.actor?.fullName || "System",
    },
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={user ? user.fullName : "Delivery Personnel Profile"}
        description={
          user
            ? `${user.email} · ${user.phone}`
            : "Inspect profile, status transitions, and audit history"
        }
        actions={
          <Link to={ROUTES.ADMIN_DELIVERY_PERSONNEL}>
            <Button size="sm" variant="outline">
              Back to List
            </Button>
          </Link>
        }
      />

      {feedback && <Alert variant={feedback.variant}>{feedback.message}</Alert>}

      {state.loading && (
        <div className="flex min-h-40 items-center justify-center rounded-md border border-line bg-surface">
          <Spinner size="md" />
        </div>
      )}

      {state.error && (
        <Alert
          variant="error"
          title="Unable to load personnel profile"
          action={
            <Button size="sm" variant="outline" onClick={loadDetail}>
              Retry
            </Button>
          }
        >
          {state.error.message}
        </Alert>
      )}

      {user && (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Profile & Operational Status</CardTitle>
                <CardDescription>
                  Account status and availability are managed exclusively by
                  backend workflow rules.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-ink-secondary">Account Status</p>
                  <div className="mt-1">
                    <Badge tone="neutral">{user.accountStatus}</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Availability</p>
                  <div className="mt-1">
                    <Badge tone="neutral">{user.availabilityStatus}</Badge>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Email</p>
                  <p className="mt-0.5 font-medium text-ink-primary">
                    {user.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Phone</p>
                  <p className="mt-0.5 font-medium text-ink-primary">
                    {user.phone}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-ink-secondary">Address</p>
                  <p className="mt-0.5 text-ink-primary">
                    {user.address || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Registered At</p>
                  <p className="mt-0.5 text-ink-primary">
                    {formatDateTime(user.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Last Login</p>
                  <p className="mt-0.5 text-ink-primary">
                    {formatDateTime(user.lastLoginAt)}
                  </p>
                </div>
                {user.rejectionReason && (
                  <div className="sm:col-span-2">
                    <Alert variant="warning" title="Rejection reason">
                      {user.rejectionReason}
                    </Alert>
                  </div>
                )}
                {user.suspensionReason && (
                  <div className="sm:col-span-2">
                    <Alert variant="error" title="Suspension reason">
                      {user.suspensionReason}
                    </Alert>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Administrative Actions</CardTitle>
                <CardDescription>
                  Status actions require confirmation and are logged.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(user.accountStatus === "PENDING_APPROVAL" ||
                  user.accountStatus === "REJECTED") && (
                  <Button
                    fullWidth
                    onClick={() =>
                      setModalState({
                        open: true,
                        type: "approve",
                        reason: "",
                        error: "",
                        submitting: false,
                      })
                    }
                  >
                    Approve Account
                  </Button>
                )}

                {user.accountStatus === "PENDING_APPROVAL" && (
                  <Button
                    fullWidth
                    variant="outline"
                    onClick={() =>
                      setModalState({
                        open: true,
                        type: "reject",
                        reason: "",
                        error: "",
                        submitting: false,
                      })
                    }
                  >
                    Reject Registration
                  </Button>
                )}

                {user.accountStatus === "ACTIVE" && (
                  <Button
                    fullWidth
                    variant="danger"
                    onClick={() =>
                      setModalState({
                        open: true,
                        type: "suspend",
                        reason: "",
                        error: "",
                        submitting: false,
                      })
                    }
                  >
                    Suspend Account
                  </Button>
                )}

                {user.accountStatus === "SUSPENDED" && (
                  <Button
                    fullWidth
                    onClick={() =>
                      setModalState({
                        open: true,
                        type: "reactivate",
                        reason: "",
                        error: "",
                        submitting: false,
                      })
                    }
                  >
                    Reactivate Account
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Account Audit History</CardTitle>
              <CardDescription>
                Administrative and security events associated with this user
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table
                columns={auditColumns}
                rows={auditLogs}
                keyField="id"
                emptyTitle="No audit history"
                emptyDescription="No administrative actions recorded yet."
              />
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={modalState.open}
        onClose={() =>
          !modalState.submitting &&
          setModalState((prev) => ({ ...prev, open: false }))
        }
        title={
          modalState.type === "approve"
            ? "Approve Account"
            : modalState.type === "reject"
            ? "Reject Registration"
            : modalState.type === "suspend"
            ? "Suspend Account"
            : "Reactivate Account"
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={modalState.submitting}
              onClick={() =>
                setModalState((prev) => ({ ...prev, open: false }))
              }
            >
              Cancel
            </Button>
            <Button
              variant={modalState.type === "suspend" ? "danger" : "primary"}
              loading={modalState.submitting}
              onClick={handleAction}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modalState.error && <Alert variant="error">{modalState.error}</Alert>}
          {modalState.type === "approve" ? (
            <p className="text-sm text-ink-secondary">
              Confirm approval for {user?.fullName}.
            </p>
          ) : (
            <Textarea
              label={
                modalState.type === "reactivate"
                  ? "Reason (optional)"
                  : "Reason"
              }
              required={
                modalState.type === "reject" || modalState.type === "suspend"
              }
              value={modalState.reason}
              onChange={(e) =>
                setModalState((prev) => ({ ...prev, reason: e.target.value }))
              }
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
