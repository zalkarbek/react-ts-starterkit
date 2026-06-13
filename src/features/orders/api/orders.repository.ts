// src/features/orders/api/orders.repository.ts
//
// Same pattern as users: depends on the `Transport` interface, validates every
// response at the boundary with zod. Identical structure across features = a
// predictable, copy-pasteable template.

import type { Transport } from "@/lib/api";
import { transport } from "@/lib/api";
import {
  orderListSchema,
  orderSchema,
  type CreateOrderInput,
  type Order,
  type OrderList,
  type OrderQuery,
  type OrderStatus,
} from "../model/order.schema";

export function createOrdersRepository(http: Transport) {
  return {
    async list(query: Partial<OrderQuery> = {}): Promise<OrderList> {
      return orderListSchema.parse(
        await http.request({ method: "GET", path: "orders", query }),
      );
    },

    async getById(id: string, signal?: AbortSignal): Promise<Order> {
      return orderSchema.parse(
        await http.request({ method: "GET", path: `orders/${id}`, signal }),
      );
    },

    async create(input: CreateOrderInput): Promise<Order> {
      return orderSchema.parse(
        await http.request({ method: "POST", path: "orders", body: input }),
      );
    },

    async updateStatus(id: string, status: OrderStatus): Promise<Order> {
      return orderSchema.parse(
        await http.request({ method: "PATCH", path: `orders/${id}`, body: { status } }),
      );
    },

    async remove(id: string): Promise<void> {
      await http.request({ method: "DELETE", path: `orders/${id}` });
    },
  };
}

export type OrdersRepository = ReturnType<typeof createOrdersRepository>;
export const ordersRepository = createOrdersRepository(transport);
