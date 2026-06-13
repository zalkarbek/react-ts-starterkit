// src/routes/orders/orders.tsx
//
// Thin route: composes the orders feature. Note it pulls in TWO features
// indirectly — orders (table/form) which itself reuses users — yet the route
// only knows about `@/features/orders`.

import { OrderForm, OrdersTable } from "@/features/orders";
import { QueryErrorBoundary } from "@/app/query-error-boundary";

export const handle = { breadcrumb: "Orders" };

export function meta() {
  return [
    { title: "Orders" },
    { name: "description", content: "Manage customer orders" },
  ];
}

export default function OrdersPage() {
  return (
    <div className="space-y-8">
      <section>
        <h1 className="mb-4 text-2xl font-semibold">Orders</h1>
        {/* Feature-scoped error boundary: if the list query fails, only this
            section shows the fallback (with retry), not the whole page. */}
        <QueryErrorBoundary>
          <OrdersTable />
        </QueryErrorBoundary>
      </section>

      <section className="max-w-md">
        <h2 className="mb-4 text-lg font-medium">New order</h2>
        <OrderForm />
      </section>
    </div>
  );
}
