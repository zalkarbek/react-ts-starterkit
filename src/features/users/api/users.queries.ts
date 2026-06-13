// src/features/users/api/users.queries.ts
//
// TanStack Query hooks for the users feature. This is the ONLY place server
// state for users is read/written, so caching, invalidation and loading/error
// handling live in one spot.
//
// Patterns demonstrated:
//   - a typed QUERY KEY FACTORY (`userKeys`) — prevents key typos and makes
//     targeted invalidation easy,
//   - `queryOptions` helper for reuse between hooks and route loaders,
//   - mutations that invalidate the relevant queries + toast feedback.

import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { isApiError } from "@/lib/api";
import type {
  CreateUserInput,
  UpdateUserInput,
  UserQuery,
} from "../model/user.schema";
import { usersRepository } from "./users.repository";

/** Hierarchical, type-safe query keys. Invalidate broadly or narrowly. */
export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (query: Partial<UserQuery>) => [...userKeys.lists(), query] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

/** Reusable options object — share between `useQuery` and a route loader. */
export function usersListOptions(query: Partial<UserQuery> = {}) {
  return queryOptions({
    queryKey: userKeys.list(query),
    queryFn: () => usersRepository.list(query),
    // Keep showing the previous page while the next one loads (no flicker).
    placeholderData: keepPreviousData,
  });
}

export function userDetailOptions(id: string) {
  return queryOptions({
    queryKey: userKeys.detail(id),
    // `signal` enables automatic request cancellation on unmount/refetch.
    queryFn: ({ signal }) => usersRepository.getById(id, signal),
  });
}

// ── read hooks ───────────────────────────────────────────────────────────────
export function useUsers(query: Partial<UserQuery> = {}) {
  return useQuery(usersListOptions(query));
}

export function useUser(id: string) {
  return useQuery({ ...userDetailOptions(id), enabled: Boolean(id) });
}

// ── write hooks ──────────────────────────────────────────────────────────────
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersRepository.create(input),
    onSuccess: (user) => {
      // Refresh every list; detail caches stay valid.
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success(`User "${user.name}" created`);
    },
    onError: handleMutationError,
  });
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserInput) => usersRepository.update(id, input),
    onSuccess: (user) => {
      queryClient.setQueryData(userKeys.detail(id), user); // optimistic-ish: write fresh data
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success("User updated");
    },
    onError: handleMutationError,
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersRepository.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success("User deleted");
    },
    onError: handleMutationError,
  });
}

/** Map our normalized ApiError to a user-facing toast. */
function handleMutationError(error: unknown) {
  const message = isApiError(error) ? error.message : "Something went wrong";
  toast.error(message);
}
