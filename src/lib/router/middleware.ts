// src/lib/router/middleware.ts
//
// Reusable client middleware for React Router v7 (v8_middleware flag).
//
// A `clientMiddleware` runs BEFORE a route's loader during client navigations
// and can:
//   - short-circuit (throw a redirect) to guard access,
//   - populate `context` for downstream loaders,
//   - wrap `next()` to run code after the loader (logging, timing).
//
// Export an array of these as `clientMiddleware` from any route module.

import { redirect } from "react-router";
import type { MiddlewareFunction } from "react-router";
import { ROUTES } from "@/config/app.config";
import { useAuthStore } from "@/stores/auth.store";
import { userContext } from "./context";

/**
 * Guard: requires an authenticated user. On success it stores the user in
 * `context` (read it in loaders via `context.get(userContext)`); otherwise it
 * redirects to /login, preserving the intended destination.
 */
export const requireAuth: MiddlewareFunction = ({ request, context }, next) => {
  const { token, user } = useAuthStore.getState();

  if (!token || !user) {
    const from = new URL(request.url).pathname;
    throw redirect(`${ROUTES.login}?from=${encodeURIComponent(from)}`);
  }

  context.set(userContext, user);
  return next();
};

/**
 * Authorization guard FACTORY — parameterized middleware. Call it to create a
 * guard for a specific role: `requireRole("admin")`.
 *
 * Designed to run AFTER `requireAuth` (which puts the user in `context`), so it
 * reads the user from `context` first and falls back to the store. Stacking
 * guards this way is the scalable pattern: authentication once on a parent
 * layout, authorization per nested section.
 */
export function requireRole(role: string): MiddlewareFunction {
  return ({ context }, next) => {
    const user = context.get(userContext) ?? useAuthStore.getState().user;

    if (!user?.roles.includes(role)) {
      // Thrown Responses are caught by the nearest ErrorBoundary (→ shows 403).
      throw new Response("Forbidden", { status: 403, statusText: "Forbidden" });
    }

    return next();
  };
}

/** Example "after" middleware: measure how long the loader took (dev only). */
export const withTiming: MiddlewareFunction = async ({ request }, next) => {
  const start = performance.now();
  const result = await next();
  if (import.meta.env.DEV) {
    const ms = (performance.now() - start).toFixed(1);
    console.debug(`[loader] ${new URL(request.url).pathname} — ${ms}ms`);
  }
  return result;
};
