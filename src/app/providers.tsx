// src/app/providers.tsx
//
// Single place that composes ALL app-wide React providers. `src/app` holds
// application composition/wiring (the "shell"), kept separate from `features`
// (business logic) and `lib` (technical primitives).
//
// Order matters: theme → query cache → app. Toaster is rendered here so any
// feature can call `toast()` from `sonner`.

import * as React from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { createQueryClient } from "@/lib/query/query-client";
import { bootstrap } from "./bootstrap";

export function AppProviders({ children }: { children: React.ReactNode }) {
  // useState(factory) → the client is created once per mount, never on re-render.
  const [queryClient] = React.useState(createQueryClient);

  // Run one-time startup logic on mount (idempotent — safe under StrictMode).
  React.useEffect(() => {
    void bootstrap();
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster richColors closeButton />
        {/* Add <ReactQueryDevtools /> here after installing
            @tanstack/react-query-devtools. */}
      </QueryClientProvider>
    </ThemeProvider>
  );
}
