// src/app/query-error-boundary.tsx
//
// Feature-level error boundary integrated with TanStack Query.
//
// Two pieces work together:
//   - A React *class* error boundary (the only way to catch render errors).
//   - `QueryErrorResetBoundary` from react-query, which gives a `reset()` that
//     clears errored queries so "Try again" actually refetches.
//
// Queries opt in by setting `throwOnError: true` — then a failed query THROWS
// during render and is caught here, instead of every component handling
// `isError` inline. Wrap any feature view that should fail as a unit.

import * as React from "react";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { isApiError } from "@/lib/api";
import { ErrorFallback } from "./error-fallback";

interface BoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}
interface BoundaryState {
  error: Error | null;
}

// React requires a class component for error boundaries.
class ErrorBoundaryBase extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  reset = () => {
    this.props.onReset?.(); // reset react-query error state → next render refetches
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error) {
      const detail = isApiError(error) ? error.message : "Something went wrong.";
      return <ErrorFallback title="Failed to load" detail={detail} onRetry={this.reset} />;
    }
    return this.props.children;
  }
}

export function QueryErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => <ErrorBoundaryBase onReset={reset}>{children}</ErrorBoundaryBase>}
    </QueryErrorResetBoundary>
  );
}
