import { Download } from "lucide-react";
import { Badge, Button, Card, CardContent, Input, Select } from "../ui/index.js";

const DATE_PRESET_OPTIONS = [
  { value: "TODAY", label: "Today (IST)" },
  { value: "YESTERDAY", label: "Yesterday (IST)" },
  { value: "LAST_7_DAYS", label: "Last 7 Days" },
  { value: "LAST_30_DAYS", label: "Last 30 Days" },
  { value: "THIS_MONTH", label: "This Month" },
  { value: "PREVIOUS_MONTH", label: "Previous Month" },
  { value: "CUSTOM", label: "Custom Range" },
];

export function ReportFilterBar({
  filters,
  onChangeFilter,
  dateRangeInfo,
  exportType,
  exportingFormat,
  onExport,
  extraControls = null,
}) {
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
            <span className="font-semibold text-ink-primary">
              Reporting Window:
            </span>
            {dateRangeInfo ? (
              <>
                <Badge tone="neutral" className="tabular-nums">
                  {dateRangeInfo.startDate} to {dateRangeInfo.endDate}
                </Badge>
                <span>
                  Timezone: <strong>{dateRangeInfo.timezone || "Asia/Kolkata"}</strong>
                </span>
              </>
            ) : (
              <span>Asia/Kolkata</span>
            )}
          </div>

          {exportType && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                loading={exportingFormat === "csv"}
                disabled={Boolean(exportingFormat)}
                onClick={() => onExport(exportType, "csv")}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </Button>
              <Button
                size="sm"
                variant="primary"
                loading={exportingFormat === "xlsx"}
                disabled={Boolean(exportingFormat)}
                onClick={() => onExport(exportType, "xlsx")}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Excel</span>
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Date Preset (IST)"
            options={DATE_PRESET_OPTIONS}
            value={filters.datePreset || "LAST_30_DAYS"}
            onChange={(e) => {
              const preset = e.target.value;
              onChangeFilter({
                datePreset: preset,
                ...(preset !== "CUSTOM" ? { startDate: "", endDate: "" } : {}),
                page: 1,
              });
            }}
          />

          {filters.datePreset === "CUSTOM" && (
            <>
              <Input
                label="Start Date (IST)"
                type="date"
                value={filters.startDate || ""}
                onChange={(e) =>
                  onChangeFilter({
                    datePreset: "CUSTOM",
                    startDate: e.target.value,
                    page: 1,
                  })
                }
              />
              <Input
                label="End Date (IST)"
                type="date"
                value={filters.endDate || ""}
                onChange={(e) =>
                  onChangeFilter({
                    datePreset: "CUSTOM",
                    endDate: e.target.value,
                    page: 1,
                  })
                }
              />
            </>
          )}

          {extraControls}
        </div>
      </CardContent>
    </Card>
  );
}
