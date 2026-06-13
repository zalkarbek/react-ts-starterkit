// src/shared/ui/data-table.tsx
//
// Generic, reusable table built on @tanstack/react-table. Lives in `shared/ui`
// because it is feature-agnostic — any feature passes its own `columns` + data.
// This keeps TanStack Table wiring (DRY) in one place instead of every feature
// re-implementing headers/rows/sorting.

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Skeleton } from "./skeleton";

/** Server-driven pagination state. Omit the prop for an un-paginated table. */
export interface TablePagination {
  page: number;
  pageSize: number;
  /** Total number of items on the server (across all pages). */
  total: number;
  onPageChange: (page: number) => void;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  /** Shown when `data` is empty. */
  emptyMessage?: string;
  isLoading?: boolean;
  /** How many skeleton rows to show while loading. */
  skeletonRows?: number;
  /** Pass to render server-side pagination controls. */
  pagination?: TablePagination;
  className?: string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  emptyMessage = "No data",
  isLoading = false,
  skeletonRows = 5,
  pagination,
  className,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);

  // Stable keys for skeleton rows (avoids array-index keys).
  const skeletonRowKeys = React.useMemo(
    () => Array.from({ length: skeletonRows }, (_, i) => `skeleton-row-${i}`),
    [skeletonRows],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // The server already returns one page → don't paginate client-side.
    manualPagination: pagination !== undefined,
    rowCount: pagination?.total,
  });

  return (
    <div className={cn("space-y-3", className)}>
      <div className="w-full overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/50">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="px-4 py-2 text-left font-medium select-none"
                  // Click-to-sort when the column declares it sortable.
                  onClick={header.column.getToggleSortingHandler()}
                  style={{ cursor: header.column.getCanSort() ? "pointer" : undefined }}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                  {{ asc: " ▲", desc: " ▼" }[header.column.getIsSorted() as string] ?? null}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {isLoading ? (
            // Skeleton screen: rows/cells matching the real table shape.
            skeletonRowKeys.map((rowKey) => (
              <tr key={rowKey} className="border-b last:border-0">
                {table.getAllColumns().map((column) => (
                  <td key={column.id} className="px-4 py-2">
                    <Skeleton className="h-4 w-full max-w-[16ch]" />
                  </td>
                ))}
              </tr>
            ))
          ) : table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b last:border-0 hover:bg-muted/30">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      {pagination && <PaginationControls {...pagination} isLoading={isLoading} />}
    </div>
  );
}

function PaginationControls({
  page,
  pageSize,
  total,
  onPageChange,
  isLoading,
}: TablePagination & { isLoading?: boolean }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pageCount} · {total} total
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pageCount || isLoading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
