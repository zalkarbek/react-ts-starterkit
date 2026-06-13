// src/features/users/api/users.repository.test.ts
//
// Testing the repository in isolation by INJECTING a MockTransport — the payoff
// of depending on the `Transport` interface. No network, no MSW; we assert that
//   (a) the repo builds the right RequestConfig, and
//   (b) it validates/parses the response (zod) before returning.

import { describe, expect, it, vi } from "vitest";
import { MockTransport, type Transport } from "@/lib/api";
import { createUsersRepository } from "./users.repository";

describe("usersRepository (with MockTransport)", () => {
  it("lists users and validates the envelope", async () => {
    const transport = new MockTransport(0).on("GET", "users", () => ({
      items: [
        { id: "1", name: "Ada", email: "ada@example.com", role: "admin", createdAt: "2026-01-01T10:00:00.000Z" },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    }));

    const repo = createUsersRepository(transport);
    const result = await repo.list();

    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe("Ada");
  });

  it("passes the correct RequestConfig for create()", async () => {
    // A hand-rolled spy transport lets us assert the exact call shape.
    const request = vi.fn().mockResolvedValue({
      id: "99",
      name: "Grace",
      email: "grace@example.com",
      role: "member",
      createdAt: "2026-03-01T10:00:00.000Z",
    });
    const spyTransport: Transport = { request };

    const repo = createUsersRepository(spyTransport);
    await repo.create({ name: "Grace", email: "grace@example.com", role: "member" });

    expect(request).toHaveBeenCalledWith({
      method: "POST",
      path: "users",
      body: { name: "Grace", email: "grace@example.com", role: "member" },
    });
  });

  it("throws when the response violates the schema", async () => {
    const transport = new MockTransport(0).on("GET", "users/:id", () => ({
      id: "1",
      name: "Ada",
      email: "BROKEN",
      role: "admin",
      createdAt: "2026-01-01T10:00:00.000Z",
    }));

    const repo = createUsersRepository(transport);
    await expect(repo.getById("1")).rejects.toThrow();
  });
});
