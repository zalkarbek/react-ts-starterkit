// src/shared/ui/full-screen-loader.tsx
//
// Centered full-viewport loader. Used as the app's HydrateFallback (shown once
// on cold start while the JS bundle loads and client loaders run), and reusable
// as a Suspense fallback for lazy-loaded routes.

import { IconLoader } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app.config";

export function FullScreenLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <IconLoader className="size-8 animate-spin text-muted-foreground" />
      <p className="text-sm font-medium">{APP_CONFIG.name}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
