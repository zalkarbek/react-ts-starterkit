// src/features/orders/index.ts
//
// Public API of the orders feature. Other code (routes, other features) imports
// only from `@/features/orders`.

export { OrdersTable } from "./components/orders-table";
export { OrderForm } from "./components/order-form";

export {
  useOrders,
  useOrder,
  useCreateOrder,
  useUpdateOrderStatus,
  useSetOrderStatus,
  orderKeys,
  ordersListOptions,
} from "./api/orders.queries";

export type {
  Order,
  OrderStatus,
  CreateOrderInput,
  OrderQuery,
} from "./model/order.schema";
export { orderSchema, createOrderSchema, orderStatusSchema } from "./model/order.schema";
