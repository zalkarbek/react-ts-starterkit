// src/features/orders/components/order-form.tsx
//
// RHF + zod form that ALSO composes the users feature: the "Customer" dropdown
// is populated from `useUsers()` (imported from @/features/users). One feature
// builds on another only through its public hooks — no internal imports.
//
// Also shows a NUMBER field: `register(..., { valueAsNumber: true })` so the
// value reaches the zod schema as a number, not a string.

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUsers } from "@/features/users"; // ← cross-feature reuse
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createOrderSchema,
  orderStatusSchema,
  type CreateOrderInput,
} from "../model/order.schema";
import { useCreateOrder } from "../api/orders.queries";

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-destructive";

export function OrderForm({ onCreated }: { onCreated?: () => void }) {
  const users = useUsers();
  const createOrder = useCreateOrder();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: { userId: "", total: 0, status: "pending" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    await createOrder.mutateAsync(values);
    reset();
    onCreated?.();
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="userId" className="text-sm font-medium">
          Customer
        </label>
        <select
          id="userId"
          className={cn(inputClass)}
          aria-invalid={Boolean(errors.userId)}
          disabled={users.isLoading}
          {...register("userId")}
        >
          <option value="" disabled>
            {users.isLoading ? "Loading customers…" : "Select a customer"}
          </option>
          {users.data?.items.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
        {errors.userId && <p className="text-sm text-destructive">{errors.userId.message}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="total" className="text-sm font-medium">
          Total
        </label>
        <input
          id="total"
          type="number"
          step="0.01"
          min="0"
          className={cn(inputClass)}
          aria-invalid={Boolean(errors.total)}
          {...register("total", { valueAsNumber: true })}
        />
        {errors.total && <p className="text-sm text-destructive">{errors.total.message}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="status" className="text-sm font-medium">
          Status
        </label>
        <select id="status" className={cn(inputClass)} {...register("status")}>
          {orderStatusSchema.options.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Create order"}
      </Button>
    </form>
  );
}
