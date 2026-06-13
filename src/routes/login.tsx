// src/routes/login.tsx
//
// Demo login route. Shows a route that WRITES global state (auth store) and
// then navigates to the originally-requested page (`?from=`). In a real app
// the submit handler would call an auth repository/mutation; here it fakes a
// session so the protected area is reachable.

import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/app.config";
import { useAuthStore } from "@/stores/auth.store";

export function meta() {
  return [{ title: "Sign in" }];
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const signIn = useAuthStore((s) => s.signIn);

  function handleSignIn() {
    // Replace with a real auth mutation. We fake a token + user here.
    signIn({
      token: "demo-token",
      user: { id: "1", name: "Demo User", email: "demo@example.com", roles: ["admin"] },
    });
    const from = searchParams.get("from") ?? ROUTES.users;
    void navigate(from, { replace: true });
  }

  return (
    <div className="mx-auto mt-24 max-w-sm space-y-4 text-center">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <p className="text-sm text-muted-foreground">
        Demo only — click to start an authenticated session.
      </p>
      <Button onClick={handleSignIn}>Continue as Demo User</Button>
    </div>
  );
}
