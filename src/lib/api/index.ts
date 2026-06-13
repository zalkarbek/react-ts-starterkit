// src/lib/api/index.ts
//
// Composition root for the data layer. Reads the env, picks ONE transport
// implementation, wires it to cross-cutting concerns (auth token, 401 handling)
// and exports a single ready-to-use `transport` singleton.
//
// Everything else in the app imports `transport` from here (or, in tests,
// injects a `MockTransport` into a repository factory — see users.repository).

import { env } from "@/config/env";
import { getAuthToken, useAuthStore } from "@/stores/auth.store";
import { DemoTransport } from "./demo-transport";
import { HttpTransport } from "./http-transport";
import { MockTransport } from "./mock-transport";
import { WsTransport } from "./ws-transport";
import type { RequestConfig, Transport } from "./transport.types";

/** Slice an in-memory collection like a paginated endpoint would. */
function paginate<T>(items: T[], query: RequestConfig["query"]) {
  const page = Number(query?.page) || 1;
  const pageSize = Number(query?.pageSize) || 20;
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

function createTransport(): Transport {
  switch (env.VITE_API_TRANSPORT) {
    case "demo":
      // Zero-backend default: 100 users + 100 orders, full CRUD + pagination.
      // First request is slow (skeleton visible), then fast.
      return new DemoTransport({ count: 100 });

    case "ws":
      return new WsTransport({
        url: env.VITE_WS_URL ?? "ws://localhost:3000/ws",
        getToken: getAuthToken,
      });

    case "mock": {
      // Minimal demo data so the app runs with zero backend. Replace/extend.
      const now = new Date().toISOString();
      const demoUsers = Array.from({ length: 7 }, (_, i) => ({
        id: String(i + 1),
        name: `Demo User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        role: i % 3 === 0 ? "admin" : "member",
        createdAt: now,
      }));

      return new MockTransport()
        .on("GET", "users", ({ query }) => paginate(demoUsers, query))
        .on("GET", "users/:id", ({ params }) => ({
          id: params.id,
          name: `Demo User ${params.id}`,
          email: `user${params.id}@example.com`,
          role: "admin",
          createdAt: now,
        }))
        .on("GET", "orders", ({ query }) =>
          paginate(
            [
              { id: "10", userId: "1", total: 199.99, status: "pending", createdAt: now },
              { id: "11", userId: "2", total: 49.5, status: "paid", createdAt: now },
            ],
            query,
          ),
        );
    }

    case "http":
    default:
      return new HttpTransport({
        baseUrl: env.VITE_API_URL,
        getToken: getAuthToken,
        onUnauthorized: () => useAuthStore.getState().signOut(),
      });
  }
}

/** The single shared transport instance for the whole app. */
export const transport: Transport = createTransport();

// Re-exports so consumers import from one place.
export type { Transport, RequestConfig } from "./transport.types";
export { ApiError, isApiError } from "./api-error";
export { HttpTransport } from "./http-transport";
export { WsTransport } from "./ws-transport";
export { MockTransport } from "./mock-transport";
export { DemoTransport } from "./demo-transport";
