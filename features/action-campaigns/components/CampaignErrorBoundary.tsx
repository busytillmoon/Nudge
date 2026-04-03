"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  children: ReactNode;
  fallbackMessage?: string;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class CampaignErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[CampaignErrorBoundary]", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red bg-red-bg p-6 text-center">
          <p className="text-sm font-medium text-red">
            {this.props.fallbackMessage || "Something went wrong loading campaigns."}
          </p>
          {this.state.error?.message && (
            <p className="mt-1 text-xs text-secondary-text">
              {this.state.error.message}
            </p>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-3"
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
