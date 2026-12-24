import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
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
import { shopService } from "../../services/shopService.js";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "ACTIVE", label: "ACTIVE" },
  { value: "INACTIVE", label: "INACTIVE" },
];

export function ShopsListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });
  const [feedback, setFeedback] = useState(null);
  const [statusModal, setStatusModal] = useState({
    open: false,
    shop: null,
    nextStatus: "INACTIVE",
    reason: "",
    error: "",
    submitting: false,
  });

  const loadShops = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await shopService.listShops({
        search: filters.search || undefined,
        status: filters.status || undefined,
        page: filters.page,
        limit: 15,
      });
      setState({
        loading: false,
        rows: result.shops,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [filters.search, filters.status, filters.page]);

  useEffect(() => {
    let active = true;

    shopService
      .listShops({
        search: filters.search || undefined,
        status: filters.status || undefined,
        page: filters.page,
        limit: 15,
      })
      .then((result) => {
        if (!active) return;
        setState({
          loading: false,
          rows: result.shops,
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
  }, [filters.search, filters.status, filters.page]);

  const openStatusModal = (shop) => {
    setStatusModal({
      open: true,
      shop,
      nextStatus: shop.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      reason: "",
      error: "",
      submitting: false,
    });
  };

  const handleConfirmStatus = async () => {
    if (!statusModal.shop || statusModal.submitting) return;
    setStatusModal((prev) => ({ ...prev, submitting: true, error: "" }));

    try {
      await shopService.updateShopStatus(
        statusModal.shop.id,
        statusModal.nextStatus,
        statusModal.reason.trim()
      );
      setFeedback({
        variant: "success",
        message: `${statusModal.shop.shopName} marked as ${statusModal.nextStatus}.`,
      });
      setStatusModal({
        open: false,
        shop: null,
        nextStatus: "INACTIVE",
        reason: "",
        error: "",
        submitting: false,
      });
      await loadShops();
    } catch (error) {
      setStatusModal((prev) => ({
        ...prev,
        submitting: false,
        error: error?.message || "Failed to update shop status.",
      }));
    }
  };

  const columns = [
    {
      key: "shopName",
      header: "Shop",
      render: (row) => (
        <div>
          <Link
            to={`/admin/shops/${row.id}`}
            className="font-medium text-ink-primary hover:underline"
          >
            {row.shopName}
          </Link>
          <p className="text-xs text-ink-secondary">{row.ownerName}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone" },
    {
      key: "location",
      header: "Area / City",
      render: (row) => [row.area, row.city].filter(Boolean).join(", "),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={row.status === "ACTIVE" ? "success" : "neutral"}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: "ownerUser",
      header: "Portal",
      render: (row) => {
        if (!row.ownerUser) {
          return <Badge tone="neutral">Unlinked</Badge>;
        }
        if (row.ownerUser.activationPending) {
          return <Badge tone="warning">Pending Activation</Badge>;
        }
        return <Badge tone="success">Linked</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Link to={`/admin/shops/${row.id}`}>
            <Button size="sm" variant="outline">
              View / Edit
            </Button>
          </Link>
          <Button
            size="sm"
            variant={row.status === "ACTIVE" ? "outline" : "primary"}
            onClick={() => openStatusModal(row)}
          >
            {row.status === "ACTIVE" ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      page: 1,
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shops"
        description="Register and manage retail shops served by Green Valley Eggs."
        actions={
          <Link to={ROUTES.ADMIN_SHOPS_CREATE}>
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Shop
            </Button>
          </Link>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>{feedback.message}</Alert>
      )}

      <Card>
        <CardContent className="py-4">
          <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-4">
            <Input
              placeholder="Search shop, owner, phone, area, city..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              containerClassName="md:col-span-2"
            />
            <Select
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Search
              </Button>
              {(filters.search || filters.status) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({ search: "", status: "", page: 1 });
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
        onRetry={loadShops}
        emptyTitle="No shops registered"
        emptyDescription="Add your first retail shop to start managing distribution destinations."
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
        open={statusModal.open}
        onClose={() =>
          !statusModal.submitting &&
          setStatusModal((prev) => ({ ...prev, open: false }))
        }
        title={
          statusModal.nextStatus === "INACTIVE"
            ? "Deactivate Shop"
            : "Activate Shop"
        }
        description={statusModal.shop?.shopName}
        footer={
          <>
            <Button
              variant="outline"
              disabled={statusModal.submitting}
              onClick={() =>
                setStatusModal((prev) => ({ ...prev, open: false }))
              }
            >
              Cancel
            </Button>
            <Button
              loading={statusModal.submitting}
              onClick={handleConfirmStatus}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {statusModal.error && (
            <Alert variant="error">{statusModal.error}</Alert>
          )}
          <Textarea
            label="Reason (optional)"
            placeholder="Reason for status change..."
            value={statusModal.reason}
            onChange={(e) =>
              setStatusModal((prev) => ({ ...prev, reason: e.target.value }))
            }
          />
        </div>
      </Modal>
    </div>
  );
}
