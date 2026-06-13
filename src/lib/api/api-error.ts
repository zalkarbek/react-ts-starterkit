// src/lib/api/api-error.ts
//
// A single, normalized error type for the whole data layer. Every transport
// converts its native failure (ky HTTPError, socket close, timeout, ...) into
// an `ApiError`, so UI/query code only ever has to handle ONE shape.

export interface ApiErrorBody {
  message?: string;
  code?: string;
  // Field-level validation errors: { email: ["is required"] }
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  /** HTTP-like status (0 for network/transport-level failures). */
  readonly status: number;
  /** Machine-readable code, when the backend provides one. */
  readonly code?: string;
  /** Parsed response body, when available. */
  readonly body?: ApiErrorBody;

  constructor(
    message: string,
    options: { status: number; code?: string; body?: ApiErrorBody } & ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code ?? options.body?.code;
    this.body = options.body;
  }

  /** 4xx — caller's fault (validation, auth, not found). */
  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /** 5xx or transport failure — safe to retry. */
  get isServerError(): boolean {
    return this.status === 0 || this.status >= 500;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

/** Type guard for use in `catch` blocks and query `onError` handlers. */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
