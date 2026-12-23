import { useCallback, useEffect, useState } from "react";
import apiClient from "../../lib/apiClient.js";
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
} from "../ui/index.js";

export function PhasePendingView({
  title,
  description,
  phaseLabel,
  plannedItems = [],
  showHealthCheck = false,
}) {
  const [healthState, setHealthState] = useState({
    loading: Boolean(showHealthCheck),
    data: null,
    error: null,
  });

  const checkApiHealth = useCallback(async () => {
    setHealthState({ loading: true, data: null, error: null });
    try {
      const response = await apiClient.get("/health");
      setHealthState({
        loading: false,
        data: response.data?.data || null,
        error: null,
      });
    } catch (err) {
      setHealthState({
        loading: false,
        data: null,
        error: err,
      });
    }
  }, []);

  useEffect(() => {
    if (!showHealthCheck) return undefined;

    let active = true;

    apiClient
      .get("/health")
      .then((response) => {
        if (!active) return;
        setHealthState({
          loading: false,
          data: response.data?.data || null,
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setHealthState({
          loading: false,
          data: null,
          error: err,
        });
      });

    return () => {
      active = false;
    };
  }, [showHealthCheck]);

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        actions={<Badge tone="neutral">{phaseLabel}</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Module Status</CardTitle>
            <CardDescription>
              Route and layout foundation ready for implementation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Alert variant="info" title="Pending implementation">
              This route shell is wired into the application router and layout
              system. Business logic, forms, and API queries will be added in{" "}
              <span className="font-medium text-ink-primary">{phaseLabel}</span>.
            </Alert>
            {plannedItems.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                {plannedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {showHealthCheck && (
          <Card>
            <CardHeader>
              <CardTitle>Backend API Connectivity</CardTitle>
              <CardDescription>
                Live check against GET /api/health via Axios client
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {healthState.loading && (
                <p className="text-sm text-ink-secondary">
                  Checking API health...
                </p>
              )}

              {healthState.error && (
                <Alert
                  variant="error"
                  title="API unavailable"
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={checkApiHealth}
                    >
                      Retry
                    </Button>
                  }
                >
                  {healthState.error.message}
                </Alert>
              )}

              {healthState.data && (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="text-ink-secondary">Service</span>
                    <span className="font-medium text-ink-primary">
                      {healthState.data.service}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="text-ink-secondary">Database Name</span>
                    <span className="font-medium text-ink-primary">
                      {healthState.data.database?.name || "Not connected"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-secondary">Database State</span>
                    <Badge tone="neutral">
                      {healthState.data.database?.state || "unknown"}
                    </Badge>
                  </div>
                </div>
              )}

              <div className="pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  loading={healthState.loading}
                  onClick={checkApiHealth}
                >
                  Refresh Health Status
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
