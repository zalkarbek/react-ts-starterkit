// src/config/env.ts
//
// Validated, type-safe environment configuration.
// ──────────────────────────────────────────────────────────────────────────
// WHY: never read `import.meta.env.X` directly across the codebase. Parse it
// ONCE here with zod so that:
//   - a missing/malformed var fails fast at startup (not deep in a component),
//   - every consumer gets a fully-typed, autocompleted object,
//   - defaults live in a single place.
//
// All client-exposed vars MUST be prefixed with `VITE_` (Vite requirement).
import { z } from "zod";

const envSchema = z.object({
  /** Base URL of the REST API used by the HTTP transport. */
  VITE_API_URL: z.url().default("http://localhost:3000/api"),
  /** Which transport implementation the app talks through.
   *  `demo` (default) ships 100 in-memory users/orders so the app runs with no
   *  backend; switch to `http` once you have a real API. */
  VITE_API_TRANSPORT: z.enum(["demo", "http", "ws", "mock"]).default("demo"),
  /** WebSocket endpoint, required only when VITE_API_TRANSPORT === "ws". */
  VITE_WS_URL: z.string().optional(),
  /** Convenience flag derived from Vite's mode. */
  MODE: z.string().default("development"),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  // Surface a readable error instead of letting `undefined` propagate.
  console.error(
    "❌ Invalid environment variables:",
    z.flattenError(parsed.error).fieldErrors,
  );
  throw new Error("Invalid environment variables. See console for details.");
}

export const env = Object.freeze(parsed.data);

export type Env = typeof env;
