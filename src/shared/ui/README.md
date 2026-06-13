# `shared/ui` — TanStack Table

Переиспользуемые generic-компоненты, не привязанные к домену. Главный пример —
[`data-table.tsx`](./data-table.tsx) на `@tanstack/react-table` (headless: логика
таблицы есть, разметку/стили задаём сами).

Использование в фиче:
[`features/users/components/users-table.tsx`](../../features/users/components/users-table.tsx).

---

## 1. Колонки — декларативно (`ColumnDef`)

```ts
import { type ColumnDef } from "@tanstack/react-table";

const columns: ColumnDef<User>[] = [
  { accessorKey: "name", header: "Name" },                 // простое поле
  { accessorKey: "email", header: "Email" },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => formatRelative(row.original.createdAt), // кастомный рендер ячейки
  },
  {
    id: "actions",          // нет accessorKey → задаём id
    header: "",
    enableSorting: false,
    cell: ({ row }) => <Button onClick={() => onDelete(row.original.id)}>Delete</Button>,
  },
];
```

---

## 2. Инстанс таблицы

```ts
import { useReactTable, getCoreRowModel, getSortedRowModel, flexRender, type SortingState } from "@tanstack/react-table";

const [sorting, setSorting] = React.useState<SortingState>([]);

const table = useReactTable({
  data,                       // массив строк
  columns,
  state: { sorting },
  onSortingChange: setSorting,
  getCoreRowModel: getCoreRowModel(),     // базовая модель — обязательно
  getSortedRowModel: getSortedRowModel(), // подключаем сортировку
});
```

Добавляй row-модели по мере надобности: `getFilteredRowModel`,
`getPaginationRowModel`, `getGroupedRowModel`.

---

## 3. Рендер через `flexRender`

```tsx
<thead>
  {table.getHeaderGroups().map((hg) => (
    <tr key={hg.id}>
      {hg.headers.map((h) => (
        <th key={h.id} onClick={h.column.getToggleSortingHandler()}>
          {flexRender(h.column.columnDef.header, h.getContext())}
          {{ asc: " ▲", desc: " ▼" }[h.column.getIsSorted() as string] ?? null}
        </th>
      ))}
    </tr>
  ))}
</thead>
<tbody>
  {table.getRowModel().rows.map((row) => (
    <tr key={row.id}>
      {row.getVisibleCells().map((cell) => (
        <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
      ))}
    </tr>
  ))}
</tbody>
```

`flexRender` корректно рендерит и строку-заголовок, и функцию-`cell`.

---

## 4. Generic-обёртка

[`DataTable`](./data-table.tsx) принимает `columns` + `data` + `isLoading` +
`emptyMessage` и сама рисует thead/tbody, сортировку, пустое/загрузочное
состояние. Фиче остаётся только описать колонки и передать данные из `useQuery`.

---

## 5. Skeleton-загрузка

Вместо текста «Loading…» `DataTable` на время загрузки рисует **скелет-строки**
той же формы, что реальные данные (меньше layout-shift, ощущается быстрее).
Базовый примитив — [`skeleton.tsx`](./skeleton.tsx):

```tsx
<Skeleton className="h-4 w-32" />              // строка текста
<Skeleton className="size-10 rounded-full" />  // аватар
```

В таблице это уже подключено — управляется пропсами:
```tsx
<DataTable columns={columns} data={rows} isLoading={isLoading} skeletonRows={5} />
```

Внутри `DataTable` (ветка `isLoading`):
```tsx
skeletonRowKeys.map((rowKey) => (
  <tr key={rowKey}>
    {table.getAllColumns().map((column) => (
      <td key={column.id}><Skeleton className="h-4 w-full max-w-[16ch]" /></td>
    ))}
  </tr>
))
```

Свои скелеты для карточек/форм собирай из того же `<Skeleton/>`, повторяя форму
будущего контента.

---

## 6. Серверная пагинация

`DataTable` принимает опциональный проп `pagination` — при его наличии снизу
появляются кнопки Prev/Next и «Page X of Y · N total». Страница хранится **в
URL** (`?page=N`) через хук [`usePageParam`](../hooks/use-page-param.ts):

```tsx
const PAGE_SIZE = 5;
const [page, setPage] = usePageParam();                  // ?page=N в URL
const { data, isLoading } = useUsers({ page, pageSize: PAGE_SIZE });

<DataTable
  columns={columns}
  data={data?.items ?? []}
  isLoading={isLoading}
  pagination={{ page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: setPage }}
/>
```

Как это работает end-to-end:
```
usePageParam (URL) → useUsers({page}) → repository (query) → transport → сервер
                                  ↑ возвращает {items, total, page, pageSize}
DataTable: manualPagination=true, rowCount=total  (НЕ режет на клиенте)
```

Гладкие переходы между страницами обеспечивает `placeholderData: keepPreviousData`
в `usersListOptions` (старая страница висит, пока грузится новая).

> Полноэкранный лоадер `FullScreenLoader` (тот же `shared/ui`) используется как
> `HydrateFallback` в `root.tsx` — экран при холодном старте, пока грузится бандл.

---

## 7. Правила

- ✅ Таблица headless — разметку/стили держим в обёртке `DataTable` (DRY).
- ✅ Колонки декларативно, рядом с фичей, что ими владеет.
- ✅ Данные — из TanStack Query (`data?.items ?? []`), не из локального стейта.
- ✅ Серверная пагинация/сортировка → `manualSorting/manualPagination: true` и
  передавай `state` снаружи.

> Предупреждение линтера про React Compiler на `useReactTable` — ожидаемо
> (Table возвращает немемоизируемые функции) и безопасно.
