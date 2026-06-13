# `lib/query` — TanStack Query

Server-state: загрузка, кэш, инвалидция, мутации. **Серверные данные держим
здесь, а не в zustand.**

Где в проекте: клиент — [`query-client.ts`](./query-client.ts); реальные хуки —
[`features/users/api/users.queries.ts`](../../features/users/api/users.queries.ts).

---

## 1. Клиент и провайдер

Клиент создаётся фабрикой (чтобы в тестах/SSR был изолированный кэш) и
подключается один раз в [`app/providers.tsx`](../../app/providers.tsx):

```ts
const [queryClient] = React.useState(createQueryClient);
<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
```

Глобальные дефолты (`staleTime`, `retry`, отключение ретраев на 4xx) заданы в
`createQueryClient()` — не дублируй их в каждом хуке.

---

## 2. Ключи запросов — фабрика (обязательно)

Никаких строк-ключей вручную. Иерархическая фабрика даёт типобезопасность и
точечную инвалидацию:

```ts
export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (q: Partial<UserQuery>) => [...userKeys.lists(), q] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};
```

Инвалидация: `userKeys.all` — всё; `userKeys.lists()` — только списки;
`userKeys.detail(id)` — одну карточку.

---

## 3. `queryOptions` — переиспользуемые опции

Описывай запрос один раз, используй и в хуке, и в loader-е:

```ts
export function userDetailOptions(id: string) {
  return queryOptions({
    queryKey: userKeys.detail(id),
    queryFn: ({ signal }) => usersRepository.getById(id, signal), // signal = автоотмена
  });
}

export function useUser(id: string) {
  return useQuery({ ...userDetailOptions(id), enabled: Boolean(id) });
}
```

---

## 4. Чтение

```ts
const { data, isLoading, isError, error } = useUsers({ page: 1 });
```

Полезное: `enabled` — отложить запрос; `select` — трансформировать данные;
`placeholderData: keepPreviousData` — не мигать при пагинации.

---

## 5. Мутации + инвалидация + тосты

```ts
export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersRepository.create(input),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: userKeys.lists() }); // перечитать списки
      toast.success(`User "${user.name}" created`);
    },
    onError: (e) => toast.error(isApiError(e) ? e.message : "Something went wrong"),
  });
}
```

Вызов: `const m = useCreateUser(); m.mutate(values)` или
`await m.mutateAsync(values)`. Состояния: `m.isPending`, `m.isError`.

Прямая запись в кэш без рефетча:
```ts
qc.setQueryData(userKeys.detail(id), updatedUser);
```

---

## 6. Правила

- ✅ Любой серверный запрос — через хук в `features/<f>/api/*.queries.ts`.
- ✅ `queryFn` зовёт **repository**, а не транзистор/ky напрямую.
- ✅ Прокидывай `signal` в `queryFn` — получишь автоматическую отмену.
- ❌ Не клади ответы API в zustand. Источник правды по серверным данным — кэш Query.
- ❌ Не пиши ключи строками в разных местах — только через `*Keys`-фабрику.

> Devtools: установи `@tanstack/react-query-devtools` и добавь
> `<ReactQueryDevtools />` в `app/providers.tsx` (место помечено в коде).
