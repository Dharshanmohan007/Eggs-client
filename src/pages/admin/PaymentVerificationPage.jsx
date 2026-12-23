import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Eye, IndianRupee, XCircle } from "lucide-react";
import { PaymentEvidencePreviewModal } from "../../components/delivery/PaymentEvidencePreviewModal.jsx";
import { PaymentVerifyModals } from "../../components/delivery/PaymentVerifyModals.jsx";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  PageHeader,
  Select,
  Table,
  TablePagination,
} from "../../components/ui/index.js";
import { deliveryService } from "../../services/deliveryService.js";
import { formatPaiseToInr } from "../../utils/currency.js";
import {
  formatDateTime,
  getPaymentVerificationTone,
  PAYMENT_METHOD_OPTIONS,
} from "../../utils/deliveryStatus.js";

const METHOD_FILTER_OPTIONS = [
  { value: "", label: "All Methods (UPI + CASH)" },
  ...PAYMENT_METHOD_OPTIONS,
];

export function PaymentVerificationPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    verificationStatus: "PENDING_VERIFICATION",
    paymentMethod: "",
    search: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [evidencePayment, setEvidencePayment] = useState(null);
  const [verifyTarget, setVerifyTarget] = useState(null);

  const loadPayments = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await deliveryService.listPayments({
        verificationStatus: filters.verificationStatus || undefined,
        paymentMethod: filters.paymentMethod || undefined,
        search: filters.search || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.payments,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [
    filters.verificationStatus,
    filters.paymentMethod,
    filters.search,
    filters.page,
  ]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const columns = [
    {
      key: "delivery",
      header: "Delivery & Shop",
      render: (row) => (
        <div>
          <Link
            to={`/admin/deliveries/${row.delivery}`}
            className="font-semibold text-ink-primary hover:underline"
          >
            {row.deliveryReference}
          </Link>
          <p className="text-xs text-ink-secondary">
            {row.shopSnapshot?.shopName || "—"} · {row.shopSnapshot?.city || ""}
          </p>
        </div>
      ),
    },
    {
      key: "method",
      header: "Method & Ref",
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5">
            <Badge tone="neutral">{row.paymentMethod}</Badge>
            {row.isAdminDirectPayment && (
              <Badge tone="info">Admin Direct</Badge>
            )}
          </div>
          {row.transactionReference && (
            <p className="font-mono text-ink-primary">
              {row.transactionReference}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount (INR)",
      render: (row) => (
        <span className="font-semibold tabular-nums text-ink-primary">
          {formatPaiseToInr(row.amountPaise)}
        </span>
      ),
    },
    {
      key: "submittedBy",
      header: "Submitted By",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink-primary">
            {row.submittedBy?.fullName || "—"}
          </p>
          <p className="text-ink-secondary">
            {row.submittedByRole} · {formatDateTime(row.submittedAt)}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Verification",
      render: (row) => (
        <div className="space-y-1 text-xs">
          <Badge tone={getPaymentVerificationTone(row.verificationStatus)}>
            {row.verificationStatus}
          </Badge>
          {row.verificationStatus === "VERIFIED" && row.verifiedBy && (
            <p className="text-ink-secondary">
              by {row.verifiedBy.fullName}
            </p>
          )}
          {row.verificationStatus === "REJECTED" && row.rejectionReason && (
            <p className="max-w-xs truncate text-ink-secondary">
              {row.rejectionReason}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {row.evidence?.viewPath && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEvidencePayment(row)}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Proof</span>
            </Button>
          )}

          {row.verificationStatus === "PENDING_VERIFICATION" && (
            <>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setVerifyTarget({ payment: row, mode: "verify" })}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verify</span>
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setVerifyTarget({ payment: row, mode: "reject" })}
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Reject</span>
              </Button>
            </>
          )}

          <Link to={`/admin/deliveries/${row.delivery}`}>
            <Button size="sm" variant="ghost">
              Delivery
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  const tabs = [
    { label: "Pending Verification", value: "PENDING_VERIFICATION" },
    { label: "Verified", value: "VERIFIED" },
    { label: "Rejected", value: "REJECTED" },
    { label: "All Payments", value: "" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment Verification Queue"
        description="Inspect submitted UPI and cash payments, verify actual receipt before updating paid balances, or reject discrepancies with a mandatory reason."
        actions={
          <Link to="/admin/deliveries?deliveryStatus=RECONCILED">
            <Button variant="outline">
              <IndianRupee className="h-4 w-4" />
              <span>View Reconciled Deliveries</span>
            </Button>
          </Link>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Button
            key={tab.label}
            size="sm"
            variant={
              filters.verificationStatus === tab.value ? "primary" : "outline"
            }
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                verificationStatus: tab.value,
                page: 1,
              }))
            }
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 md:grid-cols-4"
          >
            <Input
              placeholder="Search delivery ref, UTR/ref, shop, city..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select
              options={METHOD_FILTER_OPTIONS}
              value={filters.paymentMethod}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  paymentMethod: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(filters.search ||
                filters.paymentMethod ||
                filters.verificationStatus !== "PENDING_VERIFICATION") && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      verificationStatus: "PENDING_VERIFICATION",
                      paymentMethod: "",
                      search: "",
                      page: 1,
                    });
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
        onRetry={loadPayments}
        emptyTitle="No payment records match the selected filters"
        emptyDescription="Submitted delivery payments appear here for administrator verification."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />

      <PaymentEvidencePreviewModal
        payment={evidencePayment}
        open={Boolean(evidencePayment)}
        onClose={() => setEvidencePayment(null)}
      />

      <PaymentVerifyModals
        payment={verifyTarget?.payment || null}
        mode={verifyTarget?.mode || null}
        onClose={() => setVerifyTarget(null)}
        onSuccess={(result, mode) => {
          setVerifyTarget(null);
          setFeedback({
            variant: mode === "verify" ? "success" : "warning",
            message:
              mode === "verify"
                ? `Payment ${formatPaiseToInr(
                    result?.payment?.amountPaise
                  )} for ${
                    result?.payment?.deliveryReference
                  } marked VERIFIED.`
                : `Payment ${formatPaiseToInr(
                    result?.payment?.amountPaise
                  )} for ${
                    result?.payment?.deliveryReference
                  } marked REJECTED.`,
          });
          void loadPayments();
        }}
      />
    </div>
  );
}
