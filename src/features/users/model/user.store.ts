// src/features/users/model/user.store.ts
//
// Feature-scoped zustand store. Use a LOCAL store (inside the feature) for UI
// state that several components of this feature share but the rest of the app
// doesn't care about — here: the table's filter/pagination state.
//
// Rule of thumb:
//   - server data      → TanStack Query (NOT zustand),
//   - global app state  → src/stores/*,
//   - feature UI state  → feature/model/*.store.ts (this file).

import { create } from "zustand";
import type { UserRole } from "./user.schema";

interface UserFiltersState {
  search: string;
  role: UserRole | "all";
  page: number;
  setSearch: (search: string) => void;
  setRole: (role: UserRole | "all") => void;
  setPage: (page: number) => void;
  reset: () => void;
}

const initial = { search: "", role: "all" as const, page: 1 };

export const useUserFiltersStore = create<UserFiltersState>((set) => ({
  ...initial,
  // Changing a filter resets pagination to page 1 — a common UX requirement.
  setSearch: (search) => set({ search, page: 1 }),
  setRole: (role) => set({ role, page: 1 }),
  setPage: (page) => set({ page }),
  reset: () => set(initial),
}));
