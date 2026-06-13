// src/features/orders/api/orders.repository.test.ts

import { describe, expect, it, vi } from "vitest";
import { MockTransport, type Transport } from "@/lib/api";
import { createOrdersRepository } from "./orders.repository";

describe("ordersRepository (with MockTransport)", () => {
  it("lists orders and validates the envelope", async () => {
    const transport = new MockTransport(0).on("GET", "orders", () => ({
      items: [{ id: "10", userId: "1", total: 199.99, status: "pending", createdAt: "2026-03-01T10:00:00.000Z" }],
      total: 1,
      page: 1,
      pageSize: 20,
    }));

    const repo = createOrdersRepository(transport);
    const result = await repo.list();

    expect(result.items).toHaveLength(1);
    expect(result.items[0].userId).toBe("1");
  });

  it("PATCHes the status with the right RequestConfig", async () => {
    const request = vi.fn().mockResolvedValue({
      id: "10",
      userId: "1",
      total: 199.99,
      status: "paid",
      createdAt: "2026-03-01T10:00:00.000Z",
    });
    const spyTransport: Transport = { request };

    const repo = createOrdersRepository(spyTransport);
    const order = await repo.updateStatus("10", "paid");

    expect(request).toHaveBeenCalledWith({
      method: "PATCH",
      path: "orders/10",
      body: { status: "paid" },
    });
    expect(order.status).toBe("paid");
  });
});
