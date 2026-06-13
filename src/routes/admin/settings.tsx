// src/routes/admin/settings.tsx
//
// Admin-only page. It needs no guard of its own — access is already enforced by
// the two layouts above it (requireAuth + requireRole("admin")). Thin route:
// just renders content.

export const handle = { breadcrumb: "Settings" };

export function meta() {
  return [{ title: "Admin · Settings" }];
}

export default function AdminSettingsPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-muted-foreground">
        Visible only to users with the <code>admin</code> role. Non-admins get a
        403 from the role middleware before this ever renders.
      </p>
    </div>
  );
}
