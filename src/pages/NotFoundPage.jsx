import { Link } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";
import { Button, Card, CardContent, CardHeader, CardTitle } from "../components/ui/index.js";

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-app-bg p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Page Not Found (404)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-ink-secondary">
            The requested route does not exist in the Green Valley Eggs portal.
          </p>
          <Link to={ROUTES.LOGIN} className="block">
            <Button fullWidth>Go to Sign In</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
