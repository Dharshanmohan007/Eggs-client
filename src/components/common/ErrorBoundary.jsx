import { Component } from "react";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle } from "../ui/index.js";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected rendering error occurred.",
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-app-bg p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Application Error</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="error" title="Something went wrong">
                {this.state.errorMessage}
              </Alert>
              <Button fullWidth onClick={this.handleReload}>
                Reload Application
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
