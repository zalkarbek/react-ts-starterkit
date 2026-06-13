// src/routes/settings/settings-layout.tsx
//
// PREFIX layout (contrast to the pathless admin-layout). Declared with the
// `route("settings", file, [children])` form, so it BOTH adds the `/settings`
// URL segment AND wraps its children with shared chrome.
//
//   /settings           → index child  (profile.tsx)
//   /settings/security  → route child  (security.tsx)
//
// No extra middleware here — it inherits `requireAuth` from the protected
// layout it's nested under.

import { NavLink, Outlet } from "react-router";
import { ROUTES } from "@/config/app.config";

export const handle = { breadcrumb: "Settings" };

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "block text-foreground" : "block text-muted-foreground hover:text-foreground";

export default function SettingsLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[180px_1fr]">
      <aside className="space-y-1 text-sm">
        <p className="mb-2 font-medium">Settings</p>
        {/* `end` → only active on the exact index path, not on /settings/security */}
        <NavLink to={ROUTES.settings} end className={linkClass}>
          Profile
        </NavLink>
        <NavLink to={ROUTES.settingsSecurity} className={linkClass}>
          Security
        </NavLink>
      </aside>

      <section>
        <Outlet />
      </section>
    </div>
  );
}
