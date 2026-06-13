// src/features/users/index.ts
//
// ★ Public API (barrel) of the feature. ★
// The rest of the app imports ONLY from `@/features/users` — never reach into
// internal files like `./api/users.repository`. This enforces an encapsulation
// boundary: you can refactor a feature's internals freely as long as this
// surface stays stable.

// UI
export { UsersTable } from "./components/users-table";
export { UserForm } from "./components/user-form";

// Data hooks (for use in routes/other features that compose this one)
export {
  useUsers,
  useUser,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  userKeys,
  usersListOptions,
  userDetailOptions,
} from "./api/users.queries";

// Types & schemas
export type {
  User,
  UserRole,
  CreateUserInput,
  UpdateUserInput,
  UserQuery,
} from "./model/user.schema";
export { userSchema, createUserSchema } from "./model/user.schema";
