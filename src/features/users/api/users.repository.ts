// src/features/users/api/users.repository.ts
//
// The repository is the bridge between a feature and the transport layer.
// Responsibilities:
//   1. Translate domain calls (`list`, `getById`, `create`) into RequestConfigs.
//   2. VALIDATE responses with zod at the boundary — untrusted data never flows
//      into the app un-parsed (correctness + a security best practice).
//
// It depends on the `Transport` INTERFACE, not a concrete client → trivially
// testable: inject a `MockTransport` and assert behaviour with no network.

import type { Transport } from "@/lib/api";
import { transport } from "@/lib/api";
import {
  userListSchema,
  userSchema,
  type CreateUserInput,
  type UpdateUserInput,
  type User,
  type UserList,
  type UserQuery,
} from "../model/user.schema";

/** Factory: pass any Transport. Production uses the shared singleton; tests
 *  pass a MockTransport. This is Dependency Injection in plain functions. */
export function createUsersRepository(http: Transport) {
  return {
    async list(query: Partial<UserQuery> = {}): Promise<UserList> {
      const data = await http.request({ method: "GET", path: "users", query });
      // `.parse` throws on shape mismatch — caught & normalized upstream.
      return userListSchema.parse(data);
    },

    async getById(id: string, signal?: AbortSignal): Promise<User> {
      const data = await http.request({ method: "GET", path: `users/${id}`, signal });
      return userSchema.parse(data);
    },

    async create(input: CreateUserInput): Promise<User> {
      const data = await http.request({ method: "POST", path: "users", body: input });
      return userSchema.parse(data);
    },

    async update(id: string, input: UpdateUserInput): Promise<User> {
      const data = await http.request({ method: "PATCH", path: `users/${id}`, body: input });
      return userSchema.parse(data);
    },

    async remove(id: string): Promise<void> {
      await http.request({ method: "DELETE", path: `users/${id}` });
    },
  };
}

export type UsersRepository = ReturnType<typeof createUsersRepository>;

/** App-wide instance backed by the configured transport. */
export const usersRepository = createUsersRepository(transport);
