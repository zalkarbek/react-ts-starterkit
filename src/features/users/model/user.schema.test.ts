// src/features/users/model/user.schema.test.ts
//
// Testing zod schemas — pure, no DOM, microsecond-fast. Validate BOTH the happy
// path and the failure messages your forms rely on.

import { describe, expect, it } from "vitest";
import { createUserSchema, userSchema } from "./user.schema";

describe("userSchema", () => {
  it("accepts a valid user", () => {
    const result = userSchema.safeParse({
      id: "1",
      name: "Ada",
      email: "ada@example.com",
      role: "admin",
      createdAt: "2026-01-01T10:00:00.000Z",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email and unknown role", () => {
    const result = userSchema.safeParse({
      id: "1",
      name: "Ada",
      email: "not-an-email",
      role: "superadmin",
      createdAt: "2026-01-01T10:00:00.000Z",
    });
    expect(result.success).toBe(false);
  });
});

describe("createUserSchema", () => {
  it("requires a name of at least 2 characters", () => {
    const result = createUserSchema.safeParse({ name: "A", email: "a@b.com", role: "member" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toMatch(/at least 2/);
    }
  });
});
