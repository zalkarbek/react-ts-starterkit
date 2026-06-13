// src/test/msw/handlers.ts
//
// MSW request handlers — the SINGLE source of fake API behaviour, shared by
// tests (node server) and, optionally, the browser worker for local dev.
// Because the HTTP transport uses real `fetch`, MSW intercepts at the network
// layer: your repository/query code runs UNMODIFIED against these handlers.

import { HttpResponse, http } from "msw";
import { env } from "@/config/env";
import type { User } from "@/features/users";
import type { Order } from "@/features/orders";

const base = env.VITE_API_URL;

export const mockUsers: User[] = [
  { id: "1", name: "Ada Lovelace", email: "ada@example.com", role: "admin", createdAt: "2026-01-01T10:00:00.000Z" },
  { id: "2", name: "Alan Turing", email: "alan@example.com", role: "member", createdAt: "2026-02-01T10:00:00.000Z" },
  { id: "3", name: "Grace Hopper", email: "grace@example.com", role: "admin", createdAt: "2026-02-03T10:00:00.000Z" },
  { id: "4", name: "Katherine Johnson", email: "katherine@example.com", role: "member", createdAt: "2026-02-05T10:00:00.000Z" },
  { id: "5", name: "Edsger Dijkstra", email: "edsger@example.com", role: "viewer", createdAt: "2026-02-07T10:00:00.000Z" },
  { id: "6", name: "Barbara Liskov", email: "barbara@example.com", role: "admin", createdAt: "2026-02-09T10:00:00.000Z" },
  { id: "7", name: "Donald Knuth", email: "donald@example.com", role: "member", createdAt: "2026-02-11T10:00:00.000Z" },
];

export const mockOrders: Order[] = [
  { id: "10", userId: "1", total: 199.99, status: "pending", createdAt: "2026-03-01T10:00:00.000Z" },
  { id: "11", userId: "2", total: 49.5, status: "paid", createdAt: "2026-03-05T10:00:00.000Z" },
];

/** Server-side pagination: slice the collection by ?page & ?pageSize. */
function paginate<T>(items: T[], url: string) {
  const params = new URL(url).searchParams;
  const page = Number(params.get("page")) || 1;
  const pageSize = Number(params.get("pageSize")) || 20;
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    pageSize,
  };
}

export const handlers = [
  http.get(`${base}/users`, ({ request }) =>
    HttpResponse.json(paginate(mockUsers, request.url)),
  ),

  http.get(`${base}/users/:id`, ({ params }) => {
    const user = mockUsers.find((u) => u.id === params.id);
    if (!user) return new HttpResponse("Not found", { status: 404 });
    return HttpResponse.json(user);
  }),

  http.post(`${base}/users`, async ({ request }) => {
    const body = (await request.json()) as Omit<User, "id" | "createdAt">;
    const created: User = { ...body, id: "99", createdAt: new Date().toISOString() };
    return HttpResponse.json(created, { status: 201 });
  }),

  http.delete(`${base}/users/:id`, () => new HttpResponse(null, { status: 204 })),

  // ── orders ──────────────────────────────────────────────────────────────
  http.get(`${base}/orders`, ({ request }) =>
    HttpResponse.json(paginate(mockOrders, request.url)),
  ),

  http.get(`${base}/orders/:id`, ({ params }) => {
    const order = mockOrders.find((o) => o.id === params.id);
    if (!order) return new HttpResponse("Not found", { status: 404 });
    return HttpResponse.json(order);
  }),

  http.post(`${base}/orders`, async ({ request }) => {
    const body = (await request.json()) as Omit<Order, "id" | "createdAt">;
    const created: Order = { ...body, id: "99", createdAt: new Date().toISOString() };
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(`${base}/orders/:id`, async ({ params, request }) => {
    const order = mockOrders.find((o) => o.id === params.id);
    if (!order) return new HttpResponse("Not found", { status: 404 });
    const patch = (await request.json()) as Partial<Order>;
    return HttpResponse.json({ ...order, ...patch });
  }),

  http.delete(`${base}/orders/:id`, () => new HttpResponse(null, { status: 204 })),
];
