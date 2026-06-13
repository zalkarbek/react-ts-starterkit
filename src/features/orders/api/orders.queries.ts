// src/features/orders/api/orders.queries.ts
//
// TanStack Query hooks for orders. Mirrors users.queries.ts — every feature
// follows the same query-keys + options + hooks recipe.

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { isApiError } from "@/lib/api";
import type {
  CreateOrderInput,
  OrderQuery,
  OrderStatus,
} from "../model/order.schema";
import { ordersRepository } from "./orders.repository";

export const orderKeys = {
  all: ["orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (query: Partial<OrderQuery>) => [...orderKeys.lists(), query] as const,
  details: () => [...orderKeys.all, "detail"] as const,
  detail: (id: string) => [...orderKeys.details(), id] as const,
};

export function ordersListOptions(query: Partial<OrderQuery> = {}) {
  return queryOptions({
    queryKey: orderKeys.list(query),
    queryFn: () => ordersRepository.list(query),
  });
}

export function useOrders(query: Partial<OrderQuery> = {}) {
  // `throwOnError` → a failed list throws to the nearest <QueryErrorBoundary>
  // instead of being handled inline (see orders route).
  return useQuery({ ...ordersListOptions(query), throwOnError: true });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => ordersRepository.getById(id, signal),
    enabled: Boolean(id),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => ordersRepository.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      toast.success("Order created");
    },
    onError: handleMutationError,
  });
}

/** Bound to a single order id — handy on a detail page. */
export function useUpdateOrderStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: OrderStatus) => ordersRepository.updateStatus(id, status),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      toast.success("Order status updated");
    },
    onError: handleMutationError,
  });
}

/** Not bound to an id — pass `{ id, status }` at call time (e.g. per table row). */
export function useSetOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersRepository.updateStatus(id, status),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      toast.success("Order status updated");
    },
    onError: handleMutationError,
  });
}

function handleMutationError(error: unknown) {
  toast.error(isApiError(error) ? error.message : "Something went wrong");
}
