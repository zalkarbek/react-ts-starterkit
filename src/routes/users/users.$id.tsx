// src/routes/users/users.$id.tsx
//
// Detail route. Demonstrates reading a URL param and using the feature's query
// hook for data + error/loading states. `ErrorBoundary` catches thrown
// Responses (e.g. 404) rendered by React Router.

import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import type { Route } from "./+types/users.$id";
import { ROUTES } from "@/config/app.config";
import { useUser } from "@/features/users";
import { formatDate } from "@/shared/lib/format";

export function meta() {
  return [{ title: "User details" }];
}

export default function UserDetailPage({ params }: Route.ComponentProps) {
  const { data: user, isLoading, isError, error } = useUser(params.id);

  if (isLoading) return <p>Loading…</p>;
  if (isError) return <p className="text-destructive">{error.message}</p>;
  if (!user) return null;

  return (
    <div className="space-y-2">
      <Link to={ROUTES.users} className="text-sm underline">
        ← Back to users
      </Link>
      <h1 className="text-2xl font-semibold">{user.name}</h1>
      <p>Email: {user.email}</p>
      <p className="capitalize">Role: {user.role}</p>
      <p>Joined: {formatDate(user.createdAt)}</p>
    </div>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error)) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">{error.status}</h1>
        <p>{error.data}</p>
      </div>
    );
  }
  return <h1>Unexpected error</h1>;
}
