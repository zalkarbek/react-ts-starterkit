// src/shared/hooks/use-page-param.ts
//
// Stores the current page in the URL (`?page=2`) instead of local state. Why:
//   - the URL is shareable / bookmarkable,
//   - browser back/forward navigates between pages,
//   - a refresh keeps you on the same page.
//
// Reusable across any paginated list (users, orders, …).

import * as React from "react";
import { useSearchParams } from "react-router";

export function usePageParam(defaultPage = 1): [number, (page: number) => void] {
  const [searchParams, setSearchParams] = useSearchParams();

  const raw = Number(searchParams.get("page"));
  const page = Number.isInteger(raw) && raw > 0 ? raw : defaultPage;

  const setPage = React.useCallback(
    (next: number) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          // Keep URLs clean: page 1 has no query param.
          if (next <= 1) params.delete("page");
          else params.set("page", String(next));
          return params;
        },
        { preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  return [page, setPage];
}
