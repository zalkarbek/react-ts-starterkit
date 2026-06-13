// src/routes/users/users.tsx
//
// Thin ROUTE module. Routes should stay thin: parse params, set <meta>, and
// compose feature components. Business logic + data live in `@/features/users`.

import { UserForm, UsersTable } from "@/features/users";

// Picked up by <Breadcrumbs /> in the protected layout.
export const handle = { breadcrumb: "Users" };

export function meta() {
  return [
    { title: "Users" },
    { name: "description", content: "Manage application users" },
  ];
}

export default function UsersPage() {
  return (
    <div className="space-y-8">
      <section>
        <h1 className="mb-4 text-2xl font-semibold">Users</h1>
        <UsersTable />
      </section>

      <section className="max-w-md">
        <h2 className="mb-4 text-lg font-medium">Add user</h2>
        <UserForm />
      </section>
    </div>
  );
}
