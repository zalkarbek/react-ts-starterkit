// src/features/users/api/users.queries.test.tsx
//
// Testing TanStack Query hooks against MSW. This is an INTEGRATION test of the
// data layer: hook → query → repository → http transport → (MSW) → back.
// We render the hook with a provider wrapper and wait for the async state.

import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { env } from "@/config/env";
import { createTestQueryClient } from "@/test/test-utils";
import { server } from "@/test/msw/server";
import { mockUsers } from "@/test/msw/handlers";
import { useUsers } from "./users.queries";

function wrapper({ children }: { children: React.ReactNode }) {
  const client = createTestQueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useUsers", () => {
  it("returns the list from the API (default handler)", async () => {
    const { result } = renderHook(() => useUsers(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.total).toBe(mockUsers.length);
    expect(result.current.data?.items[0].name).toBe("Ada Lovelace");
  });

  it("paginates server-side (page 2, pageSize 5)", async () => {
    const { result } = renderHook(() => useUsers({ page: 2, pageSize: 5 }), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // 7 users, pageSize 5 → page 2 has the remaining 2.
    expect(result.current.data?.items).toHaveLength(mockUsers.length - 5);
    expect(result.current.data?.page).toBe(2);
    expect(result.current.data?.items[0].id).toBe("6");
  });

  it("surfaces a normalized ApiError on 500 (per-test override)", async () => {
    // Override just this endpoint for this test; setup.ts resets it after.
    server.use(
      http.get(`${env.VITE_API_URL}/users`, () =>
        HttpResponse.json({ message: "boom" }, { status: 500 }),
      ),
    );

    const { result } = renderHook(() => useUsers(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("boom");
  });
});
