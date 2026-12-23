import { useCallback, useEffect, useState } from "react";
import {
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
import { auditLogService } from "../../services/auditLogService.js";

const MODULE_OPTIONS = [
  { value: "", label: "All Modules" },
  { value: "AUTH", label: "AUTH" },
  { value: "USERS", label: "USERS" },
  { value: "SHOPS", label: "SHOPS" },
  { value: "INVENTORY", label: "INVENTORY" },
  { value: "SEEDER", label: "SEEDER" },
];

export function AuditLogsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    module: "",
    startDate: "",
    endDate: "",
    page: 1,
  });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    pagination: { page: 1, totalPages: 1, totalItems: 0 },
    error: null,
  });

  const loadLogs = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const result = await auditLogService.listAuditLogs({
        search: filters.search || undefined,
        module: filters.module || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        page: filters.page,
        limit: 25,
      });
      setState({
        loading: false,
        rows: result.logs,
        pagination: result.pagination,
        error: null,
      });
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error }));
    }
  }, [
    filters.search,
    filters.module,
    filters.startDate,
    filters.endDate,
    filters.page,
  ]);

  useEffect(() => {
    let active = true;

    auditLogService
      .listAuditLogs({
        search: filters.search || undefined,
        module: filters.module || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        page: filters.page,
        limit: 25,
      })
      .then((result) => {
        if (!active) return;
        setState({
          loading: false,
          rows: result.logs,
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
  }, [
    filters.search,
    filters.module,
    filters.startDate,
    filters.endDate,
    filters.page,
  ]);

  const columns = [
    {
      key: "createdAt",
      header: "Timestamp",
      render: (row) => new Date(row.createdAt).toLocaleString(),
    },
    {
      key: "module",
      header: "Module",
      render: (row) => <Badge tone="neutral">{row.module}</Badge>,
    },
    {
      key: "action",
      header: "Action",
      render: (row) => (
        <span className="font-mono text-xs font-medium text-ink-primary">
          {row.action}
        </span>
      ),
    },
    { key: "description", header: "Description" },
    {
      key: "actor",
      header: "Performed By",
      render: (row) =>
        row.actor ? `${row.actor.fullName} (${row.actor.role})` : "System",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        description="Immutable record of authentication, personnel, shop, and warehouse inventory operations."
      />

      <Card>
        <CardContent className="py-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters((prev) => ({
                ...prev,
                search: searchInput.trim(),
                page: 1,
              }));
            }}
            className="grid gap-3 md:grid-cols-5"
          >
            <Input
              placeholder="Search description or action..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Select
              value={filters.module}
              options={MODULE_OPTIONS}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  module: e.target.value,
                  page: 1,
                }))
              }
            />
            <Input
              type="date"
              aria-label="Start date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  startDate: e.target.value,
                  page: 1,
                }))
              }
            />
            <Input
              type="date"
              aria-label="End date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  endDate: e.target.value,
                  page: 1,
                }))
              }
            />
            <div className="flex items-center gap-2">
              <Button type="submit" variant="outline" fullWidth>
                Filter
              </Button>
              {(filters.search ||
                filters.module ||
                filters.startDate ||
                filters.endDate) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSearchInput("");
                    setFilters({
                      search: "",
                      module: "",
                      startDate: "",
                      endDate: "",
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
        onRetry={loadLogs}
        emptyTitle="No audit logs found"
        emptyDescription="Try clearing or broadening your search filters."
      />

      <TablePagination
        page={state.pagination.page}
        totalPages={state.pagination.totalPages}
        totalItems={state.pagination.totalItems}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
      />
    </div>
  );
}
