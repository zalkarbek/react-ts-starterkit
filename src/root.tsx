// src/root.tsx
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  Link,
  isRouteErrorResponse,
} from "react-router";
import type { Route } from "./+types/root";

import * as React from "react";
import "./app.css";
import { AppProviders } from "@/app/providers";
import { ErrorFallback } from "@/app/error-fallback";
import { FullScreenLoader } from "@/shared/ui/full-screen-loader";
import { ROUTES } from "@/config/app.config";

export function meta() {
  return [
    { title: "React Starter Kit" },
    { name: "description", content: "Production-ready React Router starter kit" },
  ];
}

// `Layout` renders the document shell. It wraps children in `AppProviders`
// (theme, query cache, toaster) so every route and the ErrorBoundary share the
// same providers.
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <Meta />
        <Links />
      </head>

      <body>
        <AppProviders>
          <header className="border-b px-6 py-3">
            <nav className="flex gap-4 text-sm">
              <Link to={ROUTES.home}>Home</Link>
              <Link to={ROUTES.about}>About</Link>
              <Link to={ROUTES.users}>Users</Link>
            </nav>
          </header>

          {children}
        </AppProviders>

        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

// Shown once on cold start, while the bundle loads and client loaders run.
export function HydrateFallback() {
  return <FullScreenLoader label="Starting up…" />;
}

export default function Root() {
  return <Outlet />;
}

// App-wide error boundary. Catches thrown Responses (404, 401, ...) and
// unexpected runtime errors so the app never shows a blank screen.
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Unexpected error";
  let detail = "Something went wrong.";

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`;
    // `error.data` is typed `any`; only use it when it's a non-empty string.
    if (typeof error.data === "string" && error.data) detail = error.data;
  } else if (import.meta.env.DEV && error instanceof Error) {
    detail = error.message;
  }

  // Reuse the shared app-level fallback (also usable by feature boundaries).
  return <ErrorFallback title={title} detail={detail} />;
}
