// src/features/users/model/user.store.test.ts
//
// Testing a zustand store. zustand stores are just functions over state, so you
// can drive them imperatively with getState()/setState() — no React needed.
// Reset to initial state between tests to keep them isolated.

import { beforeEach, describe, expect, it } from "vitest";
import { useUserFiltersStore } from "./user.store";

describe("useUserFiltersStore", () => {
  beforeEach(() => {
    useUserFiltersStore.getState().reset();
  });

  it("starts with sensible defaults", () => {
    const state = useUserFiltersStore.getState();
    expect(state.search).toBe("");
    expect(state.role).toBe("all");
    expect(state.page).toBe(1);
  });

  it("resets pagination to page 1 when the search changes", () => {
    useUserFiltersStore.getState().setPage(5);
    useUserFiltersStore.getState().setSearch("ada");

    const state = useUserFiltersStore.getState();
    expect(state.search).toBe("ada");
    expect(state.page).toBe(1);
  });
});
