// src/app/bootstrap.ts
//
// App STARTUP logic — code that must run once, before/at first render, that is
// not the job of any single feature. This is exactly the kind of "where do I
// put this?" logic that belongs in `app/`.
//
// Typical responsibilities:
//   - enable API mocking (MSW worker) in dev,
//   - init error monitoring (Sentry) / analytics,
//   - one-time runtime checks or warmups.
//
// It's intentionally idempotent (guarded by `started`) so it's safe to call
// from an effect that may run twice in React StrictMode.

import { APP_CONFIG } from "@/config/app.config";
import { env } from "@/config/env";

let started = false;

export async function bootstrap(): Promise<void> {
  if (started) return;
  started = true;

  // 1) Dev-only API mocking with MSW (frontend-first development).
  //    Requires: `npx msw init public/ --save` to generate the worker file.
  //
  // if (import.meta.env.DEV && env.VITE_API_TRANSPORT === "mock") {
  //   const { worker } = await import("@/test/msw/browser");
  //   await worker.start({ onUnhandledRequest: "bypass" });
  // }

  // 2) Error monitoring / analytics (replace with Sentry, PostHog, …).
  //
  // initErrorMonitoring(env.VITE_SENTRY_DSN);
  // initAnalytics();

  // 3) Anything else that must happen once on startup.
  if (import.meta.env.DEV) {
    console.debug(
      `[bootstrap] ${APP_CONFIG.name} ready · transport=${env.VITE_API_TRANSPORT}`,
    );
  }

  await Promise.resolve(); // keep the async signature meaningful
}
