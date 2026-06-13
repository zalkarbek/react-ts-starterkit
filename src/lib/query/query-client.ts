// src/lib/query/query-client.ts
//
// Centralized TanStack Query client factory. A factory (not a module-level
// singleton) so each test — and SSR request — gets an isolated cache.

import { QueryClient } from "@tanstack/react-query";
import { APP_CONFIG } from "@/config/app.config";
import { isApiError } from "@/lib/api";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: APP_CONFIG.query.staleTime,
        gcTime: APP_CONFIG.query.gcTime,
        // Don't retry client errors (400/401/404) — only transient failures.
        retry: (failureCount, error) => {
          if (isApiError(error) && error.isClientError) return false;
          return failureCount < APP_CONFIG.query.retry;
        },
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
