// src/lib/api/transport.types.ts
//
// ★ THE TRANSPORT ABSTRACTION ★
// ──────────────────────────────────────────────────────────────────────────
// This is the seam that lets the whole app stay independent of HOW data is
// fetched. Repositories (feature/api layer) depend ONLY on the `Transport`
// interface below — never on `ky`, `fetch`, a WebSocket, or a DB driver
// directly. That is the Dependency Inversion Principle (the "D" in SOLID):
//
//   feature.repository ──depends-on──▶ Transport (interface)
//                                          ▲
//                          ┌───────────────┼────────────────┐
//                    HttpTransport     WsTransport      MockTransport
//                       (ky)          (WebSocket)      (in-memory/tests)
//
// To switch the entire app from REST to WebSocket (or to a direct DB layer in
// a server context), you implement ONE class and flip an env var. No feature
// code changes.

/** Logical HTTP-style verbs. Even non-HTTP transports map these to intent. */
export type RequestMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Primitive values allowed in query strings. */
export type QueryValue = string | number | boolean | null | undefined;

export interface RequestConfig<TBody = unknown> {
  method: RequestMethod;
  /** Resource path relative to the transport's base, e.g. `"users/42"`. */
  path: string;
  /** Query parameters (serialized to a query string by the transport). */
  query?: Record<string, QueryValue | QueryValue[]>;
  /** Request payload for write operations. */
  body?: TBody;
  /** Extra per-request headers. */
  headers?: Record<string, string>;
  /** Abort signal — wired by TanStack Query for cancellation. */
  signal?: AbortSignal;
}

/**
 * The single method every transport must implement. Returns the *raw* decoded
 * payload (usually JSON). Validation/parsing is the repository's job, not the
 * transport's — keeping the transport dumb and reusable.
 */
export interface Transport {
  request<TResponse>(config: RequestConfig): Promise<TResponse>;
}
