// src/routes/settings/security.tsx
//
// Route child at /settings/security. Breadcrumb chain becomes "Settings / Security".

export const handle = { breadcrumb: "Security" };

export function meta() {
  return [{ title: "Settings · Security" }];
}

export default function SecurityPage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Security</h1>
      <p className="text-muted-foreground">
        Password, sessions and two-factor settings would live here.
      </p>
    </div>
  );
}
