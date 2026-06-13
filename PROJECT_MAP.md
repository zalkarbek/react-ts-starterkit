# 🗺️ PROJECT MAP — навигация по проекту (для AI-агента)

> Этот файл — **первое, что нужно прочитать** перед любой задачей. Он экономит
> токены: вместо поиска по кодовой базе смотри сюда — здесь сказано, что где
> лежит, как связано и куда вносить изменения. Подробные «как писать» — в
> README рядом с кодом (ссылки в §8). Паттерны/философия — в `ARCHITECTURE.md`.

---

## 1. TL;DR

- **Что:** production-ready стартер-шаблон (будущий `react-starterkit-2026`).
- **Стек:** React 19 · React Router 7 (framework mode, **SPA**, `ssr:false`) ·
  TanStack Query/Table · react-hook-form + zod · zustand · ky · Tailwind 4 +
  shadcn/ui · sonner · date-fns · vitest + RTL + MSW. Пакетный менеджер — **bun**.
- **Алиас:** `@/*` → `src/*`. **appDirectory:** `src`.
- **Данные по умолчанию:** `VITE_API_TRANSPORT=demo` → 100 users + 100 orders
  в памяти, БЕЗ бэкенда (первый запрос ~3с — виден скелетон).
- **Качество:** `bun run typecheck && bun run lint && bun run test && bun run build`
  должны быть зелёными (тестов сейчас 22). Один ожидаемый warning — React
  Compiler + TanStack Table в `data-table.tsx` (безопасен).

---

## 2. Ментальная модель (слои и зависимости)

```
routes/  ──вызывают──▶  features/  ──используют──▶  lib/ + shared/ + stores/ + config/
(тонкие)               (бизнес-логика)            (фундамент, без бизнес-логики)

Правила зависимостей:
  • feature → может зависеть от lib/shared/stores/config и ДРУГОЙ feature (через её index.ts)
  • feature ↔ feature: ТОЛЬКО однонаправленно (orders→users ✅, users→orders ❌)
  • lib/* НЕ импортирует features/* (нижний слой не знает о верхнем)
  • наружу фичи — только через features/<f>/index.ts (приватные внутренности не трогаем)
```

Поток данных одного запроса:
```
Component → hook useXxx (react-query) → repository → transport → данные
                 (кэш/состояния)        (zod.parse на границе)  (Demo/HTTP/WS/Mock)
```

---

## 3. Полная карта файлов (что где лежит)

### Корень / конфиг
| Файл | Назначение |
|---|---|
| `react-router.config.ts` | `ssr:false`, `appDirectory:"src"`, флаг `v8_middleware` (включает `clientMiddleware`) |
| `vite.config.ts` | плагины (tailwind, reactRouter), алиас `@` |
| `vitest.config.ts` | jsdom, setup, **`test.env.VITE_API_TRANSPORT="http"`** (тесты идут через MSW, не demo) |
| `eslint.config.js` | typed-lint; `allowExportNames` (meta/loader/middleware/handle/…) |
| `tsconfig*.json` | app/node проекты; алиас `@/*`; без `baseUrl` |
| `components.json` | конфиг shadcn (style radix-nova, иконки tabler) |
| `.env.example` | переменные; дефолт `VITE_API_TRANSPORT=demo` |

### `src/` верхний уровень
| Файл | Назначение |
|---|---|
| `root.tsx` | документ-оболочка (`<html>`), `Layout` оборачивает в `AppProviders`, `HydrateFallback` (FullScreenLoader), корневой `ErrorBoundary` (→ ErrorFallback) |
| `routes.ts` | **карта роутов** (index/route/layout) — оглавление приложения |
| `app.css` | Tailwind + shadcn + тема (CSS-переменные) |

### `src/config/` — конфигурация (НЕ бизнес-логика)
| Файл | Назначение |
|---|---|
| `env.ts` | env через zod, единственная точка чтения `import.meta.env`; экспорт `env` |
| `app.config.ts` | `APP_CONFIG` (pageSize, staleTime…) + **`ROUTES`** (все пути приложения) |

### `src/lib/` — технический фундамент
| Файл | Назначение |
|---|---|
| `lib/api/transport.types.ts` | **`Transport` интерфейс** + `RequestConfig` (главная абстракция, DIP) |
| `lib/api/api-error.ts` | единый `ApiError` + `isApiError` (нормализация ошибок) |
| `lib/api/demo-transport.ts` | **дефолт**: in-memory 100 users + 100 orders, CRUD, пагинация, задержка |
| `lib/api/http-transport.ts` | реализация на **ky** (единственное место, где есть ky); auth-токен, 401 |
| `lib/api/ws-transport.ts` | реализация на WebSocket (RPC) |
| `lib/api/mock-transport.ts` | минимальный in-memory (для DI в тестах) |
| `lib/api/index.ts` | **фабрика транспорта по env** + singleton `transport` + ре-экспорты |
| `lib/query/query-client.ts` | фабрика `QueryClient` (retry-политика, staleTime) |
| `lib/router/context.ts` | `userContext` (RouterContext для middleware→loader) |
| `lib/router/middleware.ts` | `requireAuth`, `requireRole(role)` (фабрика), `withTiming` |
| `lib/utils.ts` | `cn()` (clsx + tailwind-merge) |

### `src/shared/` — переиспользуемое между фичами (без домена)
| Файл | Назначение |
|---|---|
| `shared/ui/data-table.tsx` | generic-таблица (TanStack Table): сортировка, skeleton, **серверная пагинация** |
| `shared/ui/skeleton.tsx` | примитив `Skeleton` (пульсирующий блок) |
| `shared/ui/full-screen-loader.tsx` | полноэкранный лоадер (HydrateFallback/Suspense) |
| `shared/ui/breadcrumbs.tsx` | хлебные крошки из `useMatches()` + `handle.breadcrumb` |
| `shared/hooks/use-page-param.ts` | пагинация в URL (`?page=N`) |
| `shared/lib/format.ts` | `formatDate/formatRelative` (date-fns) + `formatCurrency` (Intl) |

### `src/stores/` — глобальное состояние (zustand)
| Файл | Назначение |
|---|---|
| `stores/auth.store.ts` | auth (token/user), `persist`, селекторы, `getAuthToken()` для не-React кода |

### `src/features/` — бизнес-фичи (вертикальные срезы)
Структура фичи одинакова. **users** — эталон, **orders** — переиспользует users.
| Файл (users / аналогично orders) | Назначение |
|---|---|
| `features/<f>/model/<f>.schema.ts` | **zod-схемы + типы** (`z.infer`) — источник правды |
| `features/users/model/user.store.ts` | (опц.) UI-стейт фичи на zustand (фильтры) |
| `features/<f>/api/<f>.repository.ts` | методы через `Transport` + `zod.parse`; фабрика `create…Repository(transport)` |
| `features/<f>/api/<f>.queries.ts` | `…Keys` (фабрика ключей), `…ListOptions`, хуки `useXxx`/мутации, тосты |
| `features/<f>/components/*-table.tsx` | таблица фичи (колонки + `DataTable`) |
| `features/<f>/components/*-form.tsx` | форма (RHF + zodResolver + мутация) |
| `features/<f>/index.ts` | **публичный API фичи** (только отсюда импортируют снаружи) |
| `features/<f>/**/*.test.ts(x)` | тесты рядом с кодом |

> orders-специфика: `orders-table.tsx` и `order-form.tsx` импортируют `useUsers`
> из `@/features/users` (join по `userId` / выпадающий список клиентов).

### `src/routes/` — тонкие роут-модули (делегируют в features)
| Файл | URL / роль |
|---|---|
| `routes/home.tsx` | `/` (лендинг) |
| `routes/about.tsx` | `/about` |
| `routes/login.tsx` | `/login` (демо-логин, пишет в auth.store) |
| `routes/layouts/protected-layout.tsx` | pathless-обёртка, `clientMiddleware:[requireAuth, withTiming]`, навигация + breadcrumbs |
| `routes/users/users.tsx` | `/users` (UsersTable + UserForm) |
| `routes/users/users.$id.tsx` | `/users/:id` (деталь + локальный ErrorBoundary) |
| `routes/orders/orders.tsx` | `/orders` (OrdersTable в `QueryErrorBoundary` + OrderForm) |
| `routes/settings/settings-layout.tsx` | `/settings` **префиксный** layout (sub-nav) |
| `routes/settings/profile.tsx` | `/settings` (index) |
| `routes/settings/security.tsx` | `/settings/security` |
| `routes/layouts/admin-layout.tsx` | **вложенный** layout, `clientMiddleware:[requireRole("admin")]` |
| `routes/admin/settings.tsx` | `/admin/settings` (только admin) |

### `src/app/` — оболочка приложения (композиция)
| Файл | Назначение |
|---|---|
| `app/providers.tsx` | все провайдеры (Theme, QueryClient, Toaster) + запуск `bootstrap()` |
| `app/bootstrap.ts` | стартовая логика (MSW worker/Sentry/аналитика) — идемпотентно |
| `app/error-fallback.tsx` | общий UI ошибки (для всех ErrorBoundary) |
| `app/query-error-boundary.tsx` | React error boundary + react-query reset (для `throwOnError`) |

### `src/components/` — shadcn/ui
| Файл | Назначение |
|---|---|
| `components/ui/button.tsx` · `sonner.tsx` · `file-upload.tsx` | примитивы shadcn (cva, asChild) |
| `components/*.tsx` (gleam/file-upload demos) | демо-блоки из реестров (можно удалить) |

### `src/test/` — тестовая инфраструктура
| Файл | Назначение |
|---|---|
| `test/setup.ts` | jest-dom + жизненный цикл MSW (`listen/resetHandlers/close`) |
| `test/test-utils.tsx` | `renderWithProviders` (свежий QueryClient) + `userEvent` |
| `test/msw/handlers.ts` | фейковый API (users/orders) + `paginate()` + `mockUsers/mockOrders` |
| `test/msw/server.ts` / `browser.ts` | MSW для node (тесты) / браузера (dev) |

---

## 4. ⚡ Задача → куда смотреть (главная таблица экономии токенов)

| Задача | Где менять / создавать |
|---|---|
| Добавить запрос к API существующей фичи | `features/<f>/api/<f>.repository.ts` (+ хук в `<f>.queries.ts`) |
| Изменить кэш/инвалидацию/мутацию | `features/<f>/api/<f>.queries.ts` |
| Изменить форму данных / валидацию / тип | `features/<f>/model/<f>.schema.ts` (тип = `z.infer`) |
| Поправить форму (поля/сабмит) | `features/<f>/components/<f>-form.tsx` |
| Поправить таблицу (колонки/действия) | `features/<f>/components/<f>-table.tsx` |
| UI-стейт фичи (фильтры/табы) | `features/<f>/model/<f>.store.ts` |
| Глобальный стейт (auth/тема) | `src/stores/*.store.ts` |
| **Новая фича** | копировать структуру `features/users/*`, добавить `index.ts`, роут в `routes.ts` |
| Новый роут/страница | `routes/*` + регистрация в `routes.ts` (+ `ROUTES` в `config/app.config.ts`) |
| Новый layout (общий каркас) | `routes/layouts/*` (pathless `layout()`) или `route(prefix, file, [children])` |
| Гвард доступа / роли | `lib/router/middleware.ts` (+ повесить `clientMiddleware` на layout) |
| Передать данные из middleware в loader | `lib/router/context.ts` (`createContext` + `context.set/get`) |
| Хлебные крошки | добавить `export const handle = { breadcrumb: "…" }` в роут |
| **Новый транспорт** (gRPC/DB/…) | новый `lib/api/<x>-transport.ts` (реализует `Transport`) + ветка в `lib/api/index.ts` + enum в `config/env.ts` |
| Поменять источник данных (demo↔http) | `.env` → `VITE_API_TRANSPORT` |
| Демо-данные (кол-во/задержка/поля) | `lib/api/demo-transport.ts` |
| Глобальный провайдер | `app/providers.tsx` |
| Стартовая инициализация | `app/bootstrap.ts` |
| Обработка ошибок (страница) | route `ErrorBoundary` экспорт; компонентная — `app/query-error-boundary.tsx` + `throwOnError` |
| Переиспользуемый компонент | `shared/ui/*` |
| Форматтер (дата/деньги) | `shared/lib/format.ts` |
| Пагинация списка | `shared/hooks/use-page-param.ts` + проп `pagination` у `DataTable` |
| Загрузочные состояния | `shared/ui/skeleton.tsx` / `full-screen-loader.tsx` |
| Тосты/уведомления | `import { toast } from "sonner"` (Toaster уже в `app/providers.tsx`) |
| Константы/пути/дефолты | `config/app.config.ts` |
| Переменные окружения | `config/env.ts` (+ `.env.example`) |
| Тест: данные API | `test/msw/handlers.ts` (или `server.use(...)` локально в тесте) |
| Тест: рендер с провайдерами | `test/test-utils.tsx` |

---

## 5. Жизненный цикл запроса (детально)

```
1. Компонент вызывает хук:        useUsers({ page })           // features/users/api/users.queries.ts
2. Хук = useQuery(queryOptions):  queryKey=userKeys.list(...)  // кэш по ключу
3. queryFn зовёт repository:      usersRepository.list(query)  // features/users/api/users.repository.ts
4. repository строит RequestConfig и зовёт transport.request() // lib/api
5. transport (по env) отдаёт данные: Demo/HTTP(ky)/WS/Mock     // lib/api/index.ts → конкретный transport
6. repository валидирует ответ:   userListSchema.parse(data)   // граница безопасности (zod)
7. ошибки нормализуются в ApiError; retry-политика — query-client.ts
8. компонент получает {data,isLoading,isError}; пагинация/скелетон — DataTable
```

---

## 6. Инварианты (что НЕЛЬЗЯ ломать)

1. Фичи импортируют чужое **только** через `features/<f>/index.ts`.
2. `lib/*` не импортирует `features/*` (demo-transport отдаёт plain-объекты).
3. Валидация ответа — в **repository** через `zod.parse` (не в transport, не в компоненте).
4. Серверные данные → TanStack Query; **не** дублировать в zustand.
5. `import.meta.env` читается только в `config/env.ts`.
6. Пути — через `ROUTES`, не строками.
7. Тип данных — `z.infer<typeof schema>`, не ручной `interface`.
8. `QueryClient` — только через фабрику в `useState` (не модульный singleton).

---

## 7. Подводные камни / версии (важно)

- **ky v2** (`http-transport.ts`): опция `prefix` (не prefixUrl); хуки получают
  один объект `state` (`{ request }` / `{ response }`); тело ошибки — в `error.data`.
- **React Router 7 + `v8_middleware`**: в SPA используется `clientMiddleware`
  (массив), контекст — `createContext` + `context.get/set`. Middleware выполняется
  parent→child (auth на родителе, role на вложенном).
- **Транспорт по умолчанию = `demo`**, а тесты форсят `http` через
  `vitest.config.ts → test.env`. Если меняешь дефолт — проверь, что MSW-тесты
  всё ещё идут через http.
- **zod v4 API**: `z.email()`, `z.url()`, `z.iso.datetime()`, `z.flattenError()`.
- **orders.useOrders** имеет `throwOnError:true` → ошибки ловит
  `QueryErrorBoundary` (а не inline). users — inline (`isError`).
- **demo-данные** обязаны проходить схемы (email без пробелов — есть `slug()`);
  страховка — `lib/api/demo-transport.test.ts`.
- Типы роутов (`./+types/*`) генерятся `react-router typegen` (часть `typecheck`).
- Один **ожидаемый** lint-warning: React Compiler + `useReactTable` в `data-table.tsx`.

---

## 8. Где детальные «как писать» (README рядом с кодом)

| Тема | Файл |
|---|---|
| Архитектура/философия/чек-листы | `ARCHITECTURE.md` |
| Транспорт + ky | `src/lib/api/README.md` |
| TanStack Query | `src/lib/query/README.md` |
| React Router (layouts/middleware) | `src/lib/router/README.md` |
| zustand | `src/stores/README.md` |
| zod | `src/features/users/model/README.md` |
| react-hook-form | `src/features/users/components/README.md` |
| Анатомия фич + переиспользование | `src/features/README.md` |
| TanStack Table + пагинация + skeleton | `src/shared/ui/README.md` |
| date-fns | `src/shared/lib/README.md` |
| sonner/тема + error boundaries | `src/app/README.md` |
| shadcn/ui | `src/components/ui/README.md` |
| config/env | `src/config/README.md` |
| vitest + RTL + MSW | `src/test/README.md` |

---

## 9. Команды и гейты качества

```bash
bun install            # зависимости
bun run dev            # дев-сервер (данные из demo-транспорта, без бэкенда)
bun run typecheck      # react-router typegen + tsc   ← обязателен (генерит ./+types)
bun run lint           # eslint (0 ошибок в нашем коде; пред-существующие в components/*.tsx — вне scope)
bun run test           # vitest (22 теста) — идёт через http+MSW
bun run build          # production-сборка
bun run coverage       # покрытие
```

**Перед сдачей задачи:** `typecheck` + `test` минимум; для UI — ещё `build`.
Демо без бэкенда: `VITE_API_TRANSPORT=demo` (дефолт). Реальный API: `http` + `VITE_API_URL`.

---

> Поддерживай этот файл в актуальном виде: добавил фичу/транспорт/роут — допиши
> строку в §3 и §4. Это самый дешёвый способ ориентироваться по проекту.
