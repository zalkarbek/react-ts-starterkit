// src/routes/settings/profile.tsx
//
// INDEX child of /settings (rendered at exactly "/settings"). Index routes get
// no breadcrumb here on purpose — they share the parent's pathname, so the
// "Settings" crumb already represents this page.

import { useAuthStore, selectUser } from "@/stores/auth.store";

export function meta() {
  return [{ title: "Settings · Profile" }];
}

export default function ProfilePage() {
  const user = useAuthStore(selectUser);

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p>Name: {user?.name ?? "—"}</p>
      <p>Email: {user?.email ?? "—"}</p>
      <p className="capitalize">Roles: {user?.roles.join(", ") || "—"}</p>
    </div>
  );
}
