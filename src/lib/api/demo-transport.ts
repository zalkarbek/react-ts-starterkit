// src/lib/api/demo-transport.ts
//
// Full in-memory implementation of `Transport` for a zero-backend demo. Unlike
// the tiny `MockTransport` (handler registry), this one ships a realistic
// dataset (100 users + 100 orders) and supports full CRUD + pagination, so the
// starter kit shows real-looking data out of the box.
//
// It deliberately adds latency: the FIRST request is slow (so you see the
// skeleton screens), subsequent ones are fast. Tune via the constructor.
//
// Layering note: this file does NOT import feature schemas — it builds plain
// objects matching the API shape. Repositories still validate with zod, so the
// data is checked at the boundary exactly like real HTTP responses.

import { ApiError } from "./api-error";
import type { RequestConfig, Transport } from "./transport.types";

interface DemoRecord {
  id: string;
  [key: string]: unknown;
}

const FIRST_NAMES = [
  "Ada", "Alan", "Grace", "Katherine", "Edsger", "Barbara", "Donald", "Linus",
  "Margaret", "Tim", "Dennis", "Ken", "Guido", "Anders", "Bjarne", "John",
  "Vint", "Radia", "Hedy", "Shafi",
];
const LAST_NAMES = [
  "Lovelace", "Turing", "Hopper", "Johnson", "Dijkstra", "Liskov", "Knuth",
  "Torvalds", "Hamilton", "Berners-Lee", "Ritchie", "Thompson", "van Rossum",
  "Hejlsberg", "Stroustrup", "McCarthy", "Cerf", "Perlman", "Lamarr", "Goldwasser",
];
const ROLES = ["admin", "member", "viewer"] as const;
const STATUSES = ["pending", "paid", "shipped", "cancelled"] as const;

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

/** Email-safe slug (drops spaces/punctuation so the address stays valid). */
function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function generateUsers(count: number): DemoRecord[] {
  return Array.from({ length: count }, (_, i) => {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const id = String(i + 1);
    return {
      id,
      name: `${first} ${last}`,
      email: `${slug(first)}.${slug(last)}.${id}@example.com`,
      role: ROLES[i % ROLES.length],
      createdAt: isoDaysAgo(count - i),
    };
  });
}

function generateOrders(count: number, users: DemoRecord[]): DemoRecord[] {
  return Array.from({ length: count }, (_, i) => {
    const user = users[(i * 3) % users.length];
    return {
      id: String(1000 + i),
      userId: user.id,
      total: Math.round((50 + ((i * 37) % 950) + 0.99) * 100) / 100,
      status: STATUSES[i % STATUSES.length],
      createdAt: isoDaysAgo(count - i),
    };
  });
}

function paginate(items: DemoRecord[], query: RequestConfig["query"]) {
  const page = Number(query?.page) || 1;
  const pageSize = Number(query?.pageSize) || 20;
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

export interface DemoTransportOptions {
  /** Items generated per collection. */
  count?: number;
  /** Delay (ms) for the very first request — long enough to see the skeleton. */
  firstLoadDelayMs?: number;
  /** Delay (ms) for every subsequent request. */
  delayMs?: number;
}

export class DemoTransport implements Transport {
  private readonly users: DemoRecord[];
  private readonly orders: DemoRecord[];
  private served = false;

  constructor(private readonly options: DemoTransportOptions = {}) {
    const count = options.count ?? 100;
    this.users = generateUsers(count);
    this.orders = generateOrders(count, this.users);
  }

  async request<TResponse>(config: RequestConfig): Promise<TResponse> {
    await this.wait(config.signal);

    const path = config.path.replace(/^\/+/, "");
    const [resource, id] = path.split("/");

    if (resource === "users") return this.handle(this.users, config, id) as TResponse;
    if (resource === "orders") return this.handle(this.orders, config, id) as TResponse;

    throw new ApiError(`No demo handler for ${config.method} ${config.path}`, { status: 404 });
  }

  private handle(
    collection: DemoRecord[],
    config: RequestConfig,
    id?: string,
  ): unknown {
    switch (config.method) {
      case "GET": {
        if (id) return findOr404(collection, id);
        return paginate(collection, config.query);
      }
      case "POST": {
        const created: DemoRecord = {
          ...(config.body as Record<string, unknown>),
          id: nextId(collection),
          createdAt: new Date().toISOString(),
        };
        collection.unshift(created);
        return created;
      }
      case "PUT":
      case "PATCH": {
        const index = collection.findIndex((item) => item.id === id);
        if (index === -1) throw new ApiError("Not found", { status: 404 });
        collection[index] = { ...collection[index], ...(config.body as Record<string, unknown>) };
        return collection[index];
      }
      case "DELETE": {
        const index = collection.findIndex((item) => item.id === id);
        if (index !== -1) collection.splice(index, 1);
        return undefined;
      }
      default:
        throw new ApiError("Unsupported method", { status: 405 });
    }
  }

  private async wait(signal?: AbortSignal): Promise<void> {
    const ms = this.served
      ? this.options.delayMs ?? 600
      : this.options.firstLoadDelayMs ?? 3000;
    this.served = true;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      });
    });
  }
}

function findOr404(collection: DemoRecord[], id: string): DemoRecord {
  const found = collection.find((item) => item.id === id);
  if (!found) throw new ApiError("Not found", { status: 404 });
  return found;
}

function nextId(collection: DemoRecord[]): string {
  const max = collection.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0);
  return String(max + 1);
}
