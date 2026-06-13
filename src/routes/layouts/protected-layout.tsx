// src/routes/layouts/protected-layout.tsx
//
// A PATHLESS LAYOUT route that guards everything nested under it.
//
// `clientMiddleware` (React Router v7 + v8_middleware flag) runs before this
// route's — and all child routes' — loaders. `requireAuth` either redirects to
// /login or writes the user into `context`. The `clientLoader` then reads that
// user out of context (no refetch) and passes it to the component.

import { Link, Outlet } from "react-router";
import type { Route } from "./+types/protected-layout";
import { ROUTES } from "@/config/app.config";
import { useAuthStore } from "@/stores/auth.store";
import { userContext } from "@/lib/router/context";
import { requireAuth, withTiming } from "@/lib/router/middleware";
import { Breadcrumbs } from "@/shared/ui/breadcrumbs";

// Order = execution order. `requireAuth` guards, `withTiming` instruments.
export const clientMiddleware = [requireAuth, withTiming];

export function clientLoader({ context }: Route.ClientLoaderArgs) {
  // Populated by `requireAuth` middleware above.
  return { user: context.get(userContext) };
}

export default function ProtectedLayout({ loaderData }: Route.ComponentProps) {
  const signOut = useAuthStore((s) => s.signOut);

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <nav className="flex gap-4 text-sm">
          <Link to={ROUTES.users}>Users</Link>
          <Link to={ROUTES.orders}>Orders</Link>
          <Link to={ROUTES.settings}>Settings</Link>
          <Link to={ROUTES.adminSettings}>Admin</Link>
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{loaderData.user?.name}</span>
          <button onClick={signOut} className="underline">
            Sign out
          </button>
        </div>
      </header>
      <main className="space-y-4 p-6">
        <Breadcrumbs />
        <Outlet />
      </main>
    </div>
  );
}
