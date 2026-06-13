// src/features/users/components/user-form.tsx
//
// ★ react-hook-form + zod + @hookform/resolvers ★
//
// Best-practice form pattern:
//   - the SAME zod schema validates the form (client) and the request (repo),
//   - `zodResolver` wires validation in; types are inferred from the schema,
//   - submit is delegated to a TanStack Query mutation (no fetch logic here),
//   - accessibility: labels, `aria-invalid`, error text tied to inputs.
//
// NOTE: uses native inputs styled with Tailwind so the kit runs with no extra
// shadcn components. Swap to `<Input>`/`<Select>` after:
//   npx shadcn@latest add input select label

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createUserSchema,
  userRoleSchema,
  type CreateUserInput,
} from "../model/user.schema";
import { useCreateUser } from "../api/users.queries";

const inputClass =
  "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-destructive";

export function UserForm({ onCreated }: { onCreated?: () => void }) {
  const createUser = useCreateUser();

  const form = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    // Always provide defaults → inputs stay controlled, types stay exact.
    defaultValues: { name: "", email: "", role: "member" },
    mode: "onTouched",
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  // RHF passes already-validated, typed values to this handler.
  const onSubmit = handleSubmit(async (values) => {
    await createUser.mutateAsync(values);
    reset();
    onCreated?.();
  });

  return (
    // `void` discards the returned promise so the handler's type is `void`
    // (satisfies the DOM onSubmit signature).
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="name"
          className={cn(inputClass)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
        {errors.name && (
          <p id="name-error" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          className={cn(inputClass)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="role" className="text-sm font-medium">
          Role
        </label>
        <select id="role" className={cn(inputClass)} {...register("role")}>
          {userRoleSchema.options.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Create user"}
      </Button>
    </form>
  );
}
