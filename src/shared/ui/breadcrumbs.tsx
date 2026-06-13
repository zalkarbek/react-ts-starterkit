// src/shared/ui/breadcrumbs.tsx
//
// Scalable breadcrumbs built from the route tree — no manual config per page.
// Each route module exports `handle = { breadcrumb: "..." }`; `useMatches()`
// returns the active match chain, and we render a crumb for every match that
// declares one. Add a new nested route → its breadcrumb appears automatically.

import { Link, useMatches } from "react-router";

interface CrumbHandle {
  breadcrumb: string;
}

function hasBreadcrumb(handle: unknown): handle is CrumbHandle {
  return (
    typeof handle === "object" &&
    handle !== null &&
    "breadcrumb" in handle &&
    typeof (handle as Record<string, unknown>).breadcrumb === "string"
  );
}

export function Breadcrumbs() {
  const matches = useMatches();
  const crumbs = matches.filter((match) => hasBreadcrumb(match.handle));

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
      {crumbs.map((match, index) => {
        const { breadcrumb } = match.handle as CrumbHandle;
        const isLast = index === crumbs.length - 1;
        return (
          <span key={match.id}>
            {index > 0 && <span className="px-1.5">/</span>}
            {isLast ? (
              <span className="text-foreground">{breadcrumb}</span>
            ) : (
              <Link to={match.pathname} className="hover:underline">
                {breadcrumb}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
