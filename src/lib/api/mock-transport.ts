// src/lib/api/mock-transport.ts
//
// In-memory implementation of `Transport`. Useful for:
//   - offline demos / Storybook,
//   - prototyping a feature before the backend exists,
//   - illustrating that a "direct data" source (e.g. a DbTransport that queries
//     a database inside a server loader) plugs in exactly the same way.
//
// You register handlers keyed by `"METHOD path-pattern"`; each returns the raw
// payload. Patterns support a single `:param` segment for convenience.

import { ApiError } from "./api-error";
import type { RequestConfig, Transport } from "./transport.types";

type MockHandler = (ctx: {
  params: Record<string, string>;
  query: RequestConfig["query"];
  body: unknown;
}) => unknown; // may also return a Promise — `unknown` already covers both

export class MockTransport implements Transport {
  private readonly handlers = new Map<string, MockHandler>();

  constructor(private readonly latencyMs = 150) {}

  /** Register a handler, e.g. `on("GET", "users/:id", ({ params }) => ...)`. */
  on(method: string, pattern: string, handler: MockHandler): this {
    this.handlers.set(`${method.toUpperCase()} ${pattern}`, handler);
    return this;
  }

  async request<TResponse>(config: RequestConfig): Promise<TResponse> {
    await delay(this.latencyMs);

    for (const [key, handler] of this.handlers) {
      const [method, pattern] = key.split(" ");
      if (method !== config.method) continue;
      const params = matchPattern(pattern, config.path);
      if (!params) continue;
      return (await handler({ params, query: config.query, body: config.body })) as TResponse;
    }

    throw new ApiError(`No mock handler for ${config.method} ${config.path}`, {
      status: 404,
    });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Returns matched params or null. Supports one `:name` per segment. */
function matchPattern(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split("/");
  const pathParts = path.replace(/^\/+/, "").split("/");
  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    const p = patternParts[i];
    if (p.startsWith(":")) {
      params[p.slice(1)] = pathParts[i];
    } else if (p !== pathParts[i]) {
      return null;
    }
  }
  return params;
}
