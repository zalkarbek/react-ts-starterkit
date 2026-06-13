// src/features/orders/components/orders-table.tsx
//
// ★ CROSS-FEATURE COMPOSITION ★
// Orders store only `userId`, but the table shows the CUSTOMER NAME. We import
// `useUsers` from the users feature's PUBLIC API (`@/features/users`) and join
// in the UI — never reaching into users' internals, never duplicating the User
// type. Both queries are cached independently by TanStack Query.

import { type ColumnDef } from "@tanstack/react-table";
import * as React from "react";
import { useUsers } from "@/features/users"; // ← reuse another feature (public API only)
import { Button } from "@/components/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { formatCurrency, formatRelative } from "@/shared/lib/format";
import type { Order } from "../model/order.schema";
import { useOrders, useSetOrderStatus } from "../api/orders.queries";

function buildColumns(
  customerName: (userId: string) => string,
  onMarkPaid: (order: Order) => void,
): ColumnDef<Order>[] {
  return [
    {
      accessorKey: "userId",
      header: "Customer",
      cell: ({ row }) => customerName(row.original.userId), // joined from users feature
    },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => formatCurrency(row.original.total),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <span className="capitalize">{row.original.status}</span>,
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => formatRelative(row.original.createdAt),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "pending" ? (
          <Button variant="ghost" size="sm" onClick={() => onMarkPaid(row.original)}>
            Mark paid
          </Button>
        ) : null,
    },
  ];
}

export function OrdersTable() {
  const orders = useOrders();
  const users = useUsers();
  const setStatus = useSetOrderStatus();

  // id → name lookup, recomputed only when users data changes.
  const nameById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users.data?.items ?? []) map.set(u.id, u.name);
    return map;
  }, [users.data]);

  // No inline `isError` branch here: `useOrders` uses `throwOnError`, so a
  // failure is rendered by the surrounding <QueryErrorBoundary> (orders route).
  const columns = buildColumns(
    (userId) => nameById.get(userId) ?? userId,
    (order) => setStatus.mutate({ id: order.id, status: "paid" }),
  );

  return (
    <DataTable
      columns={columns}
      data={orders.data?.items ?? []}
      isLoading={orders.isLoading}
      emptyMessage="No orders yet"
    />
  );
}
