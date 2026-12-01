"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Deliberately avoid leaking internal stack traces into production UI.
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <DiscoveryErrorState
          title={this.props.fallbackTitle ?? "Unable to render this section"}
          message={
            this.props.fallbackMessage ??
            "An unexpected display error occurred. You can retry without leaving the page."
          }
          onRetry={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}

interface DiscoveryErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
}

export function DiscoveryErrorState({
  title,
  message,
  onRetry,
}: DiscoveryErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-xl border border-[var(--vc-border-strong)] bg-[var(--vc-surface)] p-6 text-left"
    >
      <div className="flex items-center gap-3 text-[var(--vc-champagne)]">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h3 className="text-base font-semibold text-[var(--vc-ivory)]">
          {title}
        </h3>
      </div>
      <p className="text-sm leading-relaxed text-[var(--vc-text-secondary)]">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--vc-border-strong)] px-4 py-2 text-xs font-medium uppercase tracking-wider text-[var(--vc-champagne)] transition-colors hover:bg-[var(--vc-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vc-focus-ring)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}
