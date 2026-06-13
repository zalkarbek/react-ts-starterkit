// src/app/error-fallback.tsx
//
// App-level cross-cutting UI. `app/` is the right home for presentational
// pieces that the SHELL needs and that several boundaries reuse — here, the
// fallback shown by any ErrorBoundary.
//
// Why here and not in a feature: it's not tied to any domain (users, orders…);
// it's part of the application frame. Keeping it in one place = DRY: the root
// boundary and any feature-level boundary render the same fallback.

import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/app.config";

export interface ErrorFallbackProps {
  title: string;
  detail: string;
  /** Optional retry handler (e.g. react-query's `reset`, or `() => location.reload()`). */
  onRetry?: () => void;
}

export function ErrorFallback({ title, detail, onRetry }: ErrorFallbackProps) {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{detail}</p>

      <div className="mt-6 flex items-center justify-center gap-3">
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Button asChild>
          <Link to={ROUTES.home}>Go home</Link>
        </Button>
      </div>
    </div>
  );
}
