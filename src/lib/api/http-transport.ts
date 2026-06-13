// src/lib/api/http-transport.ts
//
// HTTP implementation of `Transport`, built on `ky`. This is the default
// transport. It is the ONLY file in the app that knows about ky — swap ky for
// axios/fetch here and nothing else changes.

import ky, { HTTPError, TimeoutError, type KyInstance } from "ky";
import { ApiError, type ApiErrorBody } from "./api-error";
import type { RequestConfig, Transport } from "./transport.types";

export interface HttpTransportOptions {
  baseUrl: string;
  /** Returns the current auth token (read lazily so it stays fresh). */
  getToken?: () => string | null | undefined;
  /** Called on 401 so the app can log the user out / refresh. */
  onUnauthorized?: () => void;
  timeoutMs?: number;
}

export class HttpTransport implements Transport {
  private readonly client: KyInstance;

  constructor(private readonly options: HttpTransportOptions) {
    this.client = ky.create({
      // `prefix` path-joins the base URL; request paths must not start with a
      // slash (guaranteed by `normalizePath` below).
      prefix: options.baseUrl,
      timeout: options.timeoutMs ?? 15_000,
      retry: { limit: 2, methods: ["get"] },
      hooks: {
        // Hooks receive a single `state` object.
        // Inject auth on every request — kept here so features never touch tokens.
        beforeRequest: [
          ({ request }) => {
            const token = options.getToken?.();
            if (token) request.headers.set("Authorization", `Bearer ${token}`);
          },
        ],
        afterResponse: [
          ({ response }) => {
            if (response.status === 401) options.onUnauthorized?.();
          },
        ],
      },
    });
  }

  async request<TResponse>(config: RequestConfig): Promise<TResponse> {
    try {
      const response = await this.client(normalizePath(config.path), {
        method: config.method,
        searchParams: toSearchParams(config.query),
        json: config.body === undefined ? undefined : config.body,
        headers: config.headers,
        signal: config.signal,
      });

      // 204 No Content / empty body → undefined.
      if (response.status === 204) return undefined as TResponse;
      const text = await response.text();
      return (text ? JSON.parse(text) : undefined) as TResponse;
    } catch (error) {
      throw toApiError(error);
    }
  }
}

// ── helpers ────────────────────────────────────────────────────────────────

/** ky's `prefix` forbids leading slashes on the path. */
function normalizePath(path: string): string {
  return path.replace(/^\/+/, "");
}

/** Flatten the query object into ky-friendly search params (arrays → repeats). */
function toSearchParams(
  query: RequestConfig["query"],
): URLSearchParams | undefined {
  if (!query) return undefined;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) params.append(key, String(item));
      }
    } else {
      params.append(key, String(value));
    }
  }
  return params;
}

/** Convert any thrown value into our normalized `ApiError`. */
function toApiError(error: unknown): ApiError {
  if (error instanceof HTTPError) {
    // ky exposes the parsed response body on `error.data`.
    const data = error.data as unknown;
    const body =
      data && typeof data === "object" ? (data as ApiErrorBody) : undefined;
    const message =
      body?.message ?? (typeof data === "string" && data ? data : error.message);
    return new ApiError(message, {
      status: error.response.status,
      body,
      cause: error,
    });
  }

  if (error instanceof TimeoutError) {
    return new ApiError("Request timed out", { status: 0, cause: error });
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    // Re-throw aborts untouched so TanStack Query treats them as cancellations.
    throw error;
  }

  return new ApiError("Network error", { status: 0, cause: error });
}
