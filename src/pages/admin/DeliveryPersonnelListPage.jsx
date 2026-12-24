import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, UserPlus } from "lucide-react";
import { CreateUserCredentialModal } from "../../components/admin/CreateUserCredentialModal.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  PageHeader,
  Select,
  Table,
  TablePagination,
  Textarea,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";
import { adminUsersService } from "../../services/adminUsersService.js";
import { ROLES } from "../../utils/authHelpers.js";

const STATUS_BADGE_TONE = {
  ACTIVE: "success",
  PENDING_APPROVAL: "warning",
  SUSPENDED: "error",
  REJECTED: "neutral",
};

const AVAILABILITY_OPTIONS = [
  { value: "", label: "All Availability" },
  { value: "AVAILABLE", label: "AVAILABLE" },
  { value: "ASSIGNED", label: "ASSIGNED" },
  { value: "ON_DELIVERY", label: "ON_DELIVERY" },
  { value: "RETURNING", label: "RETURNING" },
  { value: "INACTIVE", label: "INACTIVE" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PENDING_APPROVAL", label: "PENDING_APPROVAL" },
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "SUSPENDED", label: "SUSPENDED" },
  { value: "REJECTED", label: "REJECTED" },
];

export function DeliveryPersonnelListPage({
  defaultStatus = "",
  pendingOnlyView = false,
}) {
  const [filters, setFilters] = useState({
    search: "",
    accountStatus: defaultStatus,
    availabilityStatus: "",
    page: 1,
  });
  const [appliedSearch, setAppliedSearch] = useState("");
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [issuedCredentials, setIssuedCredentials] = useState(null);
  const [modalState, setModalState] = useState({
    open: false,
    type: null,
    targetUser: null,
    reason: "",
    error: "",
    submitting: false,
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      accountStatus: defaultStatus,
      page: 1,
    }));
  }, [defaultStatus]);

  const fetchPersonnel = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await adminUsersService.listUsers({
        role: "DELIVERY_PERSONNEL",
        accountStatus: filters.accountStatus || undefined,
        availabilityStatus: filters.availabilityStatus || undefined,
        search: appliedSearch || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.users,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filters.accountStatus, filters.availabilityStatus, filters.page, appliedSearch]);

  useEffect(() => {
    let active = true;

    adminUsersService
      .listUsers({
        role: "DELIVERY_PERSONNEL",
        accountStatus: filters.accountStatus || undefined,
        availabilityStatus: filters.availabilityStatus || undefined,
        search: appliedSearch || undefined,
        page: filters.page,
        limit: 15,
      })
      .then((result) => {
        if (!active) return;
        setState({
          loading: false,
          rows: result.users,
          pagination: result.pagination,
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        setState((prev) => ({ ...prev, loading: false, error }));
      });

    return () => {
      active = false;
    };
  }, [filters.accountStatus, filters.availabilityStatus, filters.page, appliedSearch]);

  const openActionModal = (type, targetUser) => {
    setModalState({
      open: true,
      type,
      targetUser,
      reason: "",
      error: "",
      submitting: false,
    });
  };

  const closeActionModal = () => {
    if (modalState.submitting) return;
    setModalState({
      open: false,
      type: null,
      targetUser: null,
      reason: "",
      error: "",
      submitting: false,
    });
  };

  const handleConfirmAction = async () => {
    const { type, targetUser, reason } = modalState;
    if (!targetUser || modalState.submitting) return;

    const requiresReason = type === "reject" || type === "suspend";
    if (requiresReason && reason.trim().length < 3) {
      setModalState((prev) => ({
        ...prev,
        error: "Please enter a reason of at least 3 characters.",
      }));
      return;
    }

    setModalState((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      if (type === "approve") {
        await adminUsersService.approveUser(targetUser.id);
        setFeedback({
          variant: "success",
          message: `Approved ${targetUser.fullName}.`,
        });
      } else if (type === "reject") {
        await adminUsersService.rejectUser(targetUser.id, reason.trim());
        setFeedback({
          variant: "info",
          message: `Rejected registration for ${targetUser.fullName}.`,
        });
      } else if (type === "suspend") {
        await adminUsersService.suspendUser(targetUser.id, reason.trim());
        setFeedback({
          variant: "warning",
          message: `Suspended ${targetUser.fullName}.`,
        });
      } else if (type === "reactivate") {
        await adminUsersService.reactivateUser(targetUser.id, reason.trim());
        setFeedback({
          variant: "success",
          message: `Reactivated ${targetUser.fullName}.`,
        });
      }

      setModalState({
        open: false,
        type: null,
        targetUser: null,
        reason: "",
        error: "",
        submitting: false,
      });
      await fetchPersonnel();
    } catch (error) {
      setModalState((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Action failed.",
      }));
    }
  };

  const columns = [
    {
      key: "fullName",
      header: "Name",
      render: (row) => (
        <div>
          <Link
            to={`/admin/delivery-personnel/${row.id}`}
            className="font-medium text-ink-primary hover:underline"
          >
            {row.fullName}
          </Link>
          <p className="text-xs text-ink-secondary">{row.email}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone" },
    {
      key: "accountStatus",
      header: "Account Status",
      render: (row) => (
        <Badge tone={STATUS_BADGE_TONE[row.accountStatus] || "neutral"}>
          {row.accountStatus}
        </Badge>
      ),
    },
    {
      key: "availabilityStatus",
      header: "Availability",
      render: (row) => <Badge tone="neutral">{row.availabilityStatus}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Link to={`/admin/delivery-personnel/${row.id}`}>
            <Button size="sm" variant="outline">
              Profile
            </Button>
          </Link>
          {(row.accountStatus === "PENDING_APPROVAL" ||
            row.accountStatus === "REJECTED") && (
            <Button
              size="sm"
              variant="success"
              onClick={() => openActionModal("approve", row)}
            >
              Approve
            </Button>
          )}
          {row.accountStatus === "PENDING_APPROVAL" && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => openActionModal("reject", row)}
            >
              Reject
            </Button>
          )}
          {row.accountStatus === "ACTIVE" && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => openActionModal("suspend", row)}
            >
              Suspend
            </Button>
          )}
          {row.accountStatus === "SUSPENDED" && (
            <Button
              size="sm"
              variant="success"
              onClick={() => openActionModal("reactivate", row)}
            >
              Reactivate
            </Button>
          )}
        </div>
      ),
    },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, page: 1 }));
    setAppliedSearch(filters.search.trim());
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          pendingOnlyView
            ? "Pending Personnel Approvals"
            : "Delivery Personnel"
        }
        description="Create delivery partner login credentials, review registrations, manage approval status, and monitor availability."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to={ROUTES.ADMIN_DELIVERY_PERSONNEL}>
              <Button
                size="sm"
                variant={!pendingOnlyView ? "secondary" : "outline"}
              >
                All Personnel
              </Button>
            </Link>
            <Link to={ROUTES.ADMIN_DELIVERY_PERSONNEL_PENDING}>
              <Button
                size="sm"
                variant={pendingOnlyView ? "secondary" : "outline"}
              >
                Pending Queue
              </Button>
            </Link>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setCreateOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              <span>Create Delivery Account</span>
            </Button>
          </div>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      {issuedCredentials && (
        <Alert
          variant="success"
          title={`Credentials issued for ${issuedCredentials.user.fullName}`}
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
              Save or share this password now — for security it will not be displayed again.
            </p>
          </div>
        </Alert>
      )}

      <Card>
        <CardContent className="py-4">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 md:grid-cols-4"
          >
            <Input
              placeholder="Search name, email, or phone..."
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
            />
            {!pendingOnlyView && (
              <Select
                value={filters.accountStatus}
                options={STATUS_OPTIONS}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    accountStatus: e.target.value,
                    page: 1,
                  }))
                }
              />
            )}
            <Select
              value={filters.availabilityStatus}
              options={AVAILABILITY_OPTIONS}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  availabilityStatus: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(appliedSearch || filters.availabilityStatus) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilters({
                      search: "",
                      accountStatus: defaultStatus,
                      availabilityStatus: "",
                      page: 1,
                    });
                    setAppliedSearch("");
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Table
        columns={columns}
        rows={state.rows}
        keyField="id"
        loading={state.loading}
        error={state.error}
        onRetry={fetchPersonnel}
        emptyTitle="No delivery personnel matched"
        emptyDescription="Adjust filters or wait for new delivery personnel registrations."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />

      <Modal
        open={modalState.open}
        onClose={closeActionModal}
        title={
          modalState.type === "approve"
            ? "Approve Delivery Personnel"
            : modalState.type === "reject"
            ? "Reject Registration"
            : modalState.type === "suspend"
            ? "Suspend Account"
            : "Reactivate Account"
        }
        description={
          modalState.targetUser
            ? `${modalState.targetUser.fullName} (${modalState.targetUser.email})`
            : ""
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={closeActionModal}
              disabled={modalState.submitting}
            >
              Cancel
            </Button>
            <Button
              variant={modalState.type === "suspend" ? "danger" : "primary"}
              loading={modalState.submitting}
              onClick={handleConfirmAction}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modalState.error && (
            <Alert variant="error">{modalState.error}</Alert>
          )}
          {modalState.type === "approve" ? (
            <p className="text-sm text-ink-secondary">
              Approving this account grants operational delivery portal access
              and sets initial availability to <strong>AVAILABLE</strong>.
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
              placeholder="Provide an operational reason for the audit log..."
              value={modalState.reason}
              onChange={(e) =>
                setModalState((prev) => ({ ...prev, reason: e.target.value }))
              }
            />
          )}
        </div>
      </Modal>

      <CreateUserCredentialModal
        open={createOpen}
        role={ROLES.DELIVERY_PERSONNEL}
        onClose={() => setCreateOpen(false)}
        onCreated={({ user, temporaryPassword }) => {
          setCreateOpen(false);
          setIssuedCredentials({ user, temporaryPassword });
          setFeedback({
            variant: "success",
            message: `Delivery partner account created and activated for ${user.fullName}.`,
          });
          void fetchPersonnel();
        }}
      />
    </div>
  );
}
