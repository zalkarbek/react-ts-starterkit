// src/config/app.config.ts
//
// Static, non-secret application constants. Anything that is "configuration"
// but not an environment secret lives here (pagination sizes, feature flags,
// route paths, query stale times, ...). Keeping them centralized avoids magic
// numbers scattered across features.

export const APP_CONFIG = {
  name: "React Starter Kit",
  defaultPageSize: 20,
  toastDuration: 4000,
  /** Default TanStack Query staleness (ms). Overridable per-query. */
  query: {
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: 2,
  },
} as const;

/** Centralized route paths — import these instead of hardcoding strings. */
export const ROUTES = {
  home: "/",
  about: "/about",
  login: "/login",
  users: "/users",
  user: (id: string | number) => `/users/${String(id)}`,
  orders: "/orders",
  order: (id: string | number) => `/orders/${String(id)}`,
  settings: "/settings",
  settingsSecurity: "/settings/security",
  adminSettings: "/admin/settings",
} as const;

export type AppConfig = typeof APP_CONFIG;
