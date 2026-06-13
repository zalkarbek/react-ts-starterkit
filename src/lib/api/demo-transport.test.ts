// src/lib/api/demo-transport.test.ts
//
// Guards that the in-memory demo dataset always satisfies the feature schemas
// (the demo transport isn't exercised by the MSW tests, so without this a bad
// generator — e.g. an invalid email — would only surface at runtime).

import { describe, expect, it } from "vitest";
import { orderListSchema } from "@/features/orders/model/order.schema";
import { userListSchema } from "@/features/users/model/user.schema";
import { DemoTransport } from "./demo-transport";

function makeTransport() {
  return new DemoTransport({ count: 100, firstLoadDelayMs: 0, delayMs: 0 });
}

describe("DemoTransport", () => {
  it("returns 100 schema-valid users across every page", async () => {
    const transport = makeTransport();
    for (let page = 1; page <= 5; page++) {
      const data = await transport.request({
        method: "GET",
        path: "users",
        query: { page, pageSize: 20 },
      });
      expect(() => userListSchema.parse(data)).not.toThrow();
    }
  });

  it("returns 100 schema-valid orders", async () => {
    const transport = makeTransport();
    const data = await transport.request({
      method: "GET",
      path: "orders",
      query: { page: 1, pageSize: 100 },
    });
    const parsed = orderListSchema.parse(data);
    expect(parsed.total).toBe(100);
    expect(parsed.items).toHaveLength(100);
  });

  it("supports create + get-by-id (in-memory CRUD)", async () => {
    const transport = makeTransport();
    const created = await transport.request<{ id: string }>({
      method: "POST",
      path: "users",
      body: { name: "New Person", email: "new@example.com", role: "admin" },
    });

    expect(created.id).toBeTruthy();

    const fetched = await transport.request({
      method: "GET",
      path: `users/${created.id}`,
    });
    expect(() => userListSchema.shape.items.element.parse(fetched)).not.toThrow();
  });
});
