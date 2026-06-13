// src/lib/router/context.ts
//
// React Router v7 *middleware context* objects (enabled by the
// `future.v8_middleware` flag in react-router.config.ts).
//
// A RouterContext is a typed, per-request container that middleware can write
// to and loaders/actions/child-middleware can read from via the `context`
// argument. This is how you pass data DOWN the route tree without prop drilling
// or globals — e.g. the authenticated user resolved once in a parent guard.

import { createContext } from "react-router";
import type { AuthUser } from "@/stores/auth.store";

/** Holds the user resolved by the auth middleware for this navigation. */
export const userContext = createContext<AuthUser | null>(null);
