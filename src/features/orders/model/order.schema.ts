// src/features/orders/model/order.schema.ts
//
// Schemas for the `orders` feature. Note `userId` — an order REFERENCES a user.
// The reference is by id only (a primitive); the actual User data is owned by
// the `users` feature and joined in the UI via its public hooks. This keeps the
// features decoupled (orders does not embed/duplicate the User shape).

import { z } from "zod";

export const orderStatusSchema = z.enum(["pending", "paid", "shipped", "cancelled"]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderSchema = z.object({
  id: z.string(),
  userId: z.string(), // FK → User.id (see @/features/users)
  total: z.number().nonnegative(),
  status: orderStatusSchema,
  createdAt: z.iso.datetime(),
});
export type Order = z.infer<typeof orderSchema>;

export const orderListSchema = z.object({
  items: z.array(orderSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});
export type OrderList = z.infer<typeof orderListSchema>;

export const createOrderSchema = z.object({
  userId: z.string().min(1, "Select a customer"),
  total: z.number().positive("Total must be greater than 0"),
  status: orderStatusSchema.default("pending"),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderQuerySchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  status: orderStatusSchema.optional(),
  userId: z.string().optional(),
});
export type OrderQuery = z.infer<typeof orderQuerySchema>;
