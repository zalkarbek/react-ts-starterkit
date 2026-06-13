// src/lib/api/ws-transport.ts
//
// WebSocket implementation of `Transport` using a request/response (RPC)
// pattern over a single socket. Demonstrates that the SAME repository code can
// run over a completely different transport — you only implement `request()`.
//
// Protocol (example): client sends { id, method, path, query, body }, server
// replies with { id, ok, data } or { id, ok: false, error }. Adapt to your
// backend's real protocol.

import { ApiError } from "./api-error";
import type { RequestConfig, Transport } from "./transport.types";

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
  timeout: ReturnType<typeof setTimeout>;
}

interface WsResponse {
  id: string;
  ok: boolean;
  data?: unknown;
  error?: { message: string; status?: number; code?: string };
}

export interface WsTransportOptions {
  url: string;
  getToken?: () => string | null | undefined;
  requestTimeoutMs?: number;
}

export class WsTransport implements Transport {
  private socket: WebSocket | null = null;
  private connecting: Promise<WebSocket> | null = null;
  private readonly pending = new Map<string, PendingRequest>();

  constructor(private readonly options: WsTransportOptions) {}

  async request<TResponse>(config: RequestConfig): Promise<TResponse> {
    const socket = await this.ensureConnection();
    const id = crypto.randomUUID();

    return new Promise<TResponse>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new ApiError("WebSocket request timed out", { status: 0 }));
      }, this.options.requestTimeoutMs ?? 15_000);

      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timeout });

      config.signal?.addEventListener("abort", () => {
        this.pending.delete(id);
        clearTimeout(timeout);
        reject(new DOMException("Aborted", "AbortError"));
      });

      socket.send(
        JSON.stringify({
          id,
          method: config.method,
          path: config.path,
          query: config.query,
          body: config.body,
        }),
      );
    });
  }

  private ensureConnection(): Promise<WebSocket> {
    if (this.socket?.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.socket);
    }
    if (this.connecting) return this.connecting;

    this.connecting = new Promise<WebSocket>((resolve, reject) => {
      const token = this.options.getToken?.();
      const url = token
        ? `${this.options.url}?token=${encodeURIComponent(token)}`
        : this.options.url;
      const socket = new WebSocket(url);

      socket.addEventListener("open", () => {
        this.socket = socket;
        this.connecting = null;
        resolve(socket);
      });
      socket.addEventListener("error", (event) => {
        this.connecting = null;
        reject(new ApiError("WebSocket connection failed", { status: 0, cause: event }));
      });
      socket.addEventListener("message", (event) => this.handleMessage(event));
      socket.addEventListener("close", () => this.handleClose());
    });

    return this.connecting;
  }

  private handleMessage(event: MessageEvent): void {
    let payload: WsResponse;
    try {
      payload = JSON.parse(event.data as string) as WsResponse;
    } catch {
      return; // ignore non-RPC frames (e.g. server push events)
    }

    const entry = this.pending.get(payload.id);
    if (!entry) return;

    this.pending.delete(payload.id);
    clearTimeout(entry.timeout);

    if (payload.ok) {
      entry.resolve(payload.data);
    } else {
      entry.reject(
        new ApiError(payload.error?.message ?? "WebSocket error", {
          status: payload.error?.status ?? 0,
          code: payload.error?.code,
        }),
      );
    }
  }

  private handleClose(): void {
    this.socket = null;
    // Fail any in-flight requests so callers don't hang forever.
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timeout);
      entry.reject(new ApiError("WebSocket closed", { status: 0 }));
    }
    this.pending.clear();
  }
}
