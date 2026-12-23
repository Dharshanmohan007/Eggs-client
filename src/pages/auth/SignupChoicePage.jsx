import { Link } from "react-router-dom";
import { Shield, Truck } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/index.js";
import { ROUTES } from "../../constants/routes.js";

export function SignupChoicePage() {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create an Account</CardTitle>
          <CardDescription>
            Choose the registration flow matching your role at Green Valley Eggs.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-md border border-line bg-surface-subtle p-4">
            <div className="space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded border border-line bg-surface text-ink-primary">
                <Truck className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-ink-primary">
                Delivery Personnel
              </h3>
              <p className="text-xs text-ink-secondary">
                Self-register for delivery operations. An administrator must
                approve your account before you can sign in.
              </p>
            </div>
            <Link to={ROUTES.SIGNUP_DELIVERY} className="mt-4 block">
              <Button fullWidth>Register as Delivery</Button>
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-md border border-line bg-surface-subtle p-4">
            <div className="space-y-2">
              <div className="flex h-9 w-9 items-center justify-center rounded border border-line bg-surface text-ink-primary">
                <Shield className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-ink-primary">
                Administrator (Invitation Required)
              </h3>
              <p className="text-xs text-ink-secondary">
                Restricted registration requiring a valid invitation token
                issued by an active SUPER_ADMIN.
              </p>
            </div>
            <Link to={ROUTES.SIGNUP_ADMIN} className="mt-4 block">
              <Button variant="outline" fullWidth>
                Admin Invitation Signup
              </Button>
            </Link>
          </div>
        </CardContent>

        <CardFooter className="justify-center text-xs text-ink-secondary">
          Already have an account?{" "}
          <Link
            to={ROUTES.LOGIN}
            className="ml-1 font-semibold text-ink-primary underline-offset-2 hover:underline"
          >
            Sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
