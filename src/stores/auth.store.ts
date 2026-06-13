// src/stores/auth.store.ts
//
// Global zustand store for authentication state. Lives in `src/stores`
// (cross-feature global state) rather than inside a feature, because the
// transport layer, route middleware, and many features all read it.
//
// zustand notes shown here:
//   - `persist` middleware → survives reloads (here: token in localStorage),
//   - selector-based subscriptions (components re-render only on the slice they read),
//   - `getState()` for imperative reads OUTSIDE React (used by the transport).

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  // Derived getters are intentionally NOT stored — compute in selectors instead.
  signIn: (payload: { token: string; user: AuthUser }) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: ({ token, user }) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: "auth",
      // Persist only what's needed; never persist derived/sensitive extras.
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);

// ── selectors (import these in components for minimal re-renders) ────────────
export const selectIsAuthenticated = (s: AuthState) => Boolean(s.token);
export const selectUser = (s: AuthState) => s.user;

/** Imperative read for non-React code (e.g. the HTTP transport). */
export const getAuthToken = (): string | null => useAuthStore.getState().token;
