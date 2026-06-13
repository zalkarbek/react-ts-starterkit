// src/features/users/components/users-table.tsx
//
// Feature view: composes the generic DataTable with user-specific COLUMNS and
// the `useUsers` query. Columns are declared declaratively (TanStack Table) and
// kept next to the feature that owns them.

import { type ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { usePageParam } from "@/shared/hooks/use-page-param";
import { formatRelative } from "@/shared/lib/format";
import type { User } from "../model/user.schema";
import { useDeleteUser, useUsers } from "../api/users.queries";

const PAGE_SIZE = 5;

function buildColumns(onDelete: (id: string) => void): ColumnDef<User>[] {
  return [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => <span className="capitalize">{row.original.role}</span>,
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => formatRelative(row.original.createdAt),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(row.original.id)}
        >
          Delete
        </Button>
      ),
    },
  ];
}

export function UsersTable() {
  const [page, setPage] = usePageParam(); // page lives in the URL (?page=N)
  const { data, isLoading, isError, error } = useUsers({ page, pageSize: PAGE_SIZE });
  const deleteUser = useDeleteUser();

  if (isError) {
    return (
      <p className="text-destructive">
        Failed to load users: {error.message}
      </p>
    );
  }

  return (
    <DataTable
      columns={buildColumns((id) => deleteUser.mutate(id))}
      data={data?.items ?? []}
      isLoading={isLoading}
      emptyMessage="No users yet"
      pagination={{
        page,
        pageSize: PAGE_SIZE,
        total: data?.total ?? 0,
        onPageChange: setPage,
      }}
    />
  );
}
