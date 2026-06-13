// src/routes/layouts/admin-layout.tsx
//
// NESTED layout, mounted INSIDE protected-layout (see routes.ts). This shows
// how to scale guards:
//   protected-layout  → clientMiddleware [requireAuth]      (must be logged in)
//     └─ admin-layout  → clientMiddleware [requireRole("admin")] (must be admin)
//
// Middleware runs parent→child, so by the time `requireRole` runs, `requireAuth`
// has already put the user in `context`. A non-admin hitting this section gets a
// 403 from the role guard, rendered by the nearest ErrorBoundary.
//
// The layout itself adds a section sub-navigation around its <Outlet/>.

import { NavLink, Outlet } from "react-router";
import { requireRole } from "@/lib/router/middleware";

export const clientMiddleware = [requireRole("admin")];

// Picked up by the <Breadcrumbs /> in the parent layout.
export const handle = { breadcrumb: "Admin" };

export default function AdminLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[180px_1fr]">
      <aside className="space-y-1 text-sm">
        <p className="mb-2 font-medium">Admin</p>
        <NavLink
          to="/admin/settings"
          className={({ isActive }) =>
            isActive ? "block text-foreground" : "block text-muted-foreground hover:text-foreground"
          }
        >
          Settings
        </NavLink>
      </aside>

      <section>
        <Outlet />
      </section>
    </div>
  );
}
