// src/features/users/model/user.schema.ts
//
// ★ zod as the single source of truth for a feature's data shapes. ★
//
// Pattern: define schemas, then DERIVE TypeScript types from them with
// `z.infer`. You never hand-write a `User` interface that can drift from
// validation — the type and the runtime check are always in sync.
//
// We keep three flavours:
//   - `userSchema`        → what the API returns (validated at the boundary),
//   - `createUserSchema`  → what a create form submits,
//   - `updateUserSchema`  → partial of create, for edits.

import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "member", "viewer"]);
export type UserRole = z.infer<typeof userRoleSchema>;

/** Server representation of a user (response boundary). */
export const userSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  email: z.email(),
  role: userRoleSchema,
  createdAt: z.iso.datetime(),
});
export type User = z.infer<typeof userSchema>;

/** Paginated list envelope returned by `GET /users`. */
export const userListSchema = z.object({
  items: z.array(userSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});
export type UserList = z.infer<typeof userListSchema>;

/** Form input for creating a user. Drives react-hook-form + the API request. */
export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.email("Enter a valid email"),
  role: userRoleSchema,
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

/** Edits: every field optional, but at least the same validation rules apply. */
export const updateUserSchema = createUserSchema.partial();
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

/** Query params for listing/filtering users. */
export const userQuerySchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  search: z.string().trim().optional(),
  role: userRoleSchema.optional(),
});
export type UserQuery = z.infer<typeof userQuerySchema>;
