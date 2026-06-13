// src/features/orders/model/order.schema.test.ts

import { describe, expect, it } from "vitest";
import { createOrderSchema, orderSchema } from "./order.schema";

describe("orderSchema", () => {
  it("accepts a valid order", () => {
    const result = orderSchema.safeParse({
      id: "10",
      userId: "1",
      total: 199.99,
      status: "pending",
      createdAt: "2026-03-01T10:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a negative total and unknown status", () => {
    const result = orderSchema.safeParse({
      id: "10",
      userId: "1",
      total: -5,
      status: "archived",
      createdAt: "2026-03-01T10:00:00.000Z",
    });
    expect(result.success).toBe(false);
  });
});

describe("createOrderSchema", () => {
  it("requires a customer and a positive total", () => {
    const result = createOrderSchema.safeParse({ userId: "", total: 0, status: "pending" });
    expect(result.success).toBe(false);
  });

  it("defaults status to 'pending'", () => {
    const result = createOrderSchema.parse({ userId: "1", total: 10 });
    expect(result.status).toBe("pending");
  });
});
