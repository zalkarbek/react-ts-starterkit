# `test` — vitest + Testing Library + MSW

Тестовая инфраструктура и общие утилиты. Тесты лежат рядом с кодом
(`*.test.ts(x)`), а здесь — настройка окружения.

- [`setup.ts`](./setup.ts) — глобальный setup (jest-dom + жизненный цикл MSW).
- [`test-utils.tsx`](./test-utils.tsx) — `renderWithProviders` + `userEvent`.
- [`msw/`](./msw) — `handlers` (фейковый API), `server` (node), `browser` (worker).

Запуск: `bun run test` · watch: `bun run test:watch` · покрытие: `bun run coverage`.

---

## 1. Окружение (`vitest.config.ts`)

```ts
test: {
  environment: "jsdom",                  // DOM для компонентов
  setupFiles: ["./src/test/setup.ts"],   // подключается до каждого файла
  include: ["src/**/*.{test,spec}.{ts,tsx}"],
}
```

---

## 2. Глобальный setup + жизненный цикл MSW (ключевое)

```ts
import "@testing-library/jest-dom/vitest";          // матчеры toBeInTheDocument и т.п.
import { cleanup } from "@testing-library/react";
import { server } from "./msw/server";

beforeAll(() => server.listen({ onUnhandledRequest: "error" })); // падать на незамоканном
afterEach(() => { cleanup(); server.resetHandlers(); });          // изоляция тестов
afterAll(() => server.close());
```

---

## 3. MSW — фейковый API в одном месте

```ts
// msw/handlers.ts
import { http, HttpResponse } from "msw";
export const handlers = [
  http.get(`${base}/users`, () => HttpResponse.json({ items, total, page: 1, pageSize: 20 })),
  http.post(`${base}/users`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ ...body, id: "99" }, { status: 201 });
  }),
];
// msw/server.ts → setupServer(...handlers)  (node, для тестов)
```

Перекрыть один эндпоинт в конкретном тесте (после — авто-reset):
```ts
server.use(http.get(`${base}/users`, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
```

---

## 4. Рендер с провайдерами

```ts
// test-utils.tsx — свежий QueryClient на каждый тест (retry off), + userEvent
export function renderWithProviders(ui, { queryClient = createTestQueryClient() } = {}) {
  return { user: userEvent.setup(), ...render(ui, { wrapper: ({ children }) =>
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider> }) };
}
export { renderWithProviders as render };
```

---

## 5. Шаблоны тестов (что и чем)

| Что тестируем | Инструмент | Пример |
|---|---|---|
| zod-схемы | vitest | [`model/user.schema.test.ts`](../features/users/model/user.schema.test.ts) |
| zustand-стор | vitest + `getState()` | [`model/user.store.test.ts`](../features/users/model/user.store.test.ts) |
| repository | vitest + `MockTransport`/`vi.fn()` | [`api/users.repository.test.ts`](../features/users/api/users.repository.test.ts) |
| react-query хук | RTL `renderHook` + MSW | [`api/users.queries.test.tsx`](../features/users/api/users.queries.test.tsx) |
| форма | RTL + `user-event` + MSW | [`components/user-form.test.tsx`](../features/users/components/user-form.test.tsx) |

**Компонент/форма:**
```ts
const { user } = render(<UserForm onCreated={onCreated} />);
await user.type(screen.getByLabelText(/name/i), "Grace");
await user.click(screen.getByRole("button", { name: /create user/i }));
expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
```

**Хук с асинхронным состоянием:**
```ts
const { result } = renderHook(() => useUsers(), { wrapper });
await waitFor(() => expect(result.current.isSuccess).toBe(true));
```

**Репозиторий с внедрённым транспортом (без сети):**
```ts
const repo = createUsersRepository({ request: vi.fn().mockResolvedValue(...) });
```

---

## 6. Правила

- ✅ Запросы (`getBy*`/`findBy*`) — по роли/лейблу/тексту, как видит пользователь;
  избегай `data-testid`, где можно.
- ✅ Действия — через `user-event` (асинхронно, реалистично), не `fireEvent`.
- ✅ `findBy*`/`waitFor` для async; не вставляй искусственные задержки.
- ✅ Изоляция: свежий QueryClient + `server.resetHandlers()` между тестами.
- ✅ `onUnhandledRequest: "error"` — ловит опечатки в URL запросов.
- ❌ Не тестируй детали реализации (внутренний стейт) — тестируй поведение.
