# Архитектура · React Starter Kit 2026

Гайд: **где что хранить и как правильно писать**. Структура рассчитана на
проекты любого масштаба — от лёгких до сложных production-ready.

Принципы: **SOLID**, **DRY**, **KISS**, feature-based (вертикальные срезы),
строгая типизация и валидация на границах.

---

## 1. Карта директорий

```
src/
├── app/                 # Композиция приложения (обвязка/«оболочка»)
│   └── providers.tsx    # ВСЕ глобальные провайдеры в одном месте
│
├── config/              # Конфигурация (НЕ бизнес-логика)
│   ├── env.ts           # ★ env, валидируется zod — единая точка чтения import.meta.env
│   └── app.config.ts    # константы, пути роутов (ROUTES), дефолты
│
├── lib/                 # Технический фундамент (переиспользуемо, без бизнес-логики)
│   ├── api/             # ★★ ТРАНСПОРТНЫЙ СЛОЙ (Demo / HTTP / WS / Mock за одним интерфейсом)
│   │   ├── transport.types.ts   # interface Transport — главная абстракция (DIP)
│   │   ├── api-error.ts         # единый ApiError + isApiError
│   │   ├── demo-transport.ts    # ★ in-memory 100 users + 100 orders, CRUD (дефолт, без бэкенда)
│   │   ├── http-transport.ts    # реализация на ky
│   │   ├── ws-transport.ts      # реализация на WebSocket (RPC)
│   │   ├── mock-transport.ts    # минимальная in-memory реализация (для DI в тестах)
│   │   └── index.ts             # фабрика + singleton `transport` (выбор по env)
│   ├── query/           # TanStack Query client (фабрика)
│   ├── router/          # context + clientMiddleware для React Router
│   └── utils.ts         # cn() и прочие мелкие утилиты
│
├── shared/              # Переиспользуемое МЕЖДУ фичами (не привязано к домену)
│   ├── ui/              # generic-компоненты (DataTable, Skeleton, FullScreenLoader)
│   ├── hooks/           # generic-хуки (usePageParam — пагинация в URL)
│   └── lib/             # форматтеры (date-fns) и т.п.
│
├── components/ui/       # shadcn-примитивы (тут их ждёт shadcn CLI)
├── hooks/               # глобальные хуки
├── stores/              # ★ глобальные zustand-сторы (auth и т.п.)
│
├── features/            # ★★ БИЗНЕС-ФИЧИ — основное место для кода (см. features/README.md)
│   ├── users/           # эталонный вертикальный срез
│   │   ├── api/         # repository (запросы) + react-query хуки
│   │   │   ├── users.repository.ts   # запросы через Transport + валидация zod
│   │   │   └── users.queries.ts      # useQuery/useMutation + queryKeys
│   │   ├── model/       # схемы zod, типы, zustand-стор фичи
│   │   │   ├── user.schema.ts        # ★ zod = источник правды для типов
│   │   │   └── user.store.ts         # UI-состояние фичи (фильтры и т.п.)
│   │   ├── components/  # компоненты фичи (форма, таблица)
│   │   ├── *.test.ts(x) # тесты рядом с кодом
│   │   └── index.ts     # ★ публичный API фичи (barrel) — наружу только отсюда
│   └── orders/          # 2-я фича: ПЕРЕИСПОЛЬЗУЕТ users (заказ → клиент по userId)
│
├── routes/              # ТОНКИЕ роут-модули React Router
│   ├── layouts/         # layout-роуты (+ clientMiddleware-гварды)
│   ├── home.tsx
│   ├── login.tsx
│   └── users/           # делегируют в @/features/users
│
├── test/                # тестовая инфраструктура
│   ├── setup.ts         # глобальный setup (jest-dom + MSW lifecycle)
│   ├── test-utils.tsx   # renderWithProviders + userEvent
│   └── msw/             # handlers (фейковый API), server (node), browser (worker)
│
├── root.tsx             # документ-оболочка + AppProviders + ErrorBoundary
├── routes.ts            # карта роутов (index/route/layout)
└── app.css
```

### Куда писать что — короткая шпаргалка

| Хочу написать…                          | Куда                                            |
|-----------------------------------------|-------------------------------------------------|
| Запрос к API                            | `features/<f>/api/*.repository.ts`              |
| Кэш/загрузку/мутации                    | `features/<f>/api/*.queries.ts` (react-query)  |
| Тип данных, валидацию                   | `features/<f>/model/*.schema.ts` (zod)         |
| Форму                                   | `features/<f>/components/*-form.tsx` (RHF+zod) |
| Таблицу                                 | `features/<f>/components/*-table.tsx`          |
| UI-состояние фичи (фильтры, табы)       | `features/<f>/model/*.store.ts` (zustand)      |
| Глобальное состояние (auth, тема)       | `stores/*.store.ts`                            |
| Переиспользуемый компонент              | `shared/ui/*`                                   |
| Хелпер форматирования                   | `shared/lib/*`                                  |
| Новый транспорт (gRPC, DB, …)           | `lib/api/*-transport.ts` (реализует `Transport`)|
| Новый роут                              | `routes/*` + запись в `routes.ts`              |
| Гвард доступа                           | `lib/router/middleware.ts` → `clientMiddleware`|

**Золотое правило импортов:** наружу фича отдаёт ТОЛЬКО `index.ts`. Никто не
лезет в `features/users/api/...` напрямую — импортируем из `@/features/users`.

---

## 2. ★ Транспортный слой (главное требование)

Цель: приложение **не знает**, как именно приходят данные — по HTTP, WebSocket
или из БД. Все фичи зависят только от интерфейса `Transport`, а не от `ky`.

```
feature.repository ──depends-on──▶ Transport (интерфейс)   ← Dependency Inversion
                                       ▲
                  ┌──────────────┬─────┴──────┬──────────────┐
            DemoTransport   HttpTransport  WsTransport   MockTransport
            (100 в памяти)     (ky)        (WebSocket)   (in-memory, DI)
```

Поток данных:

```
Component → useQuery (react-query) → repository → transport → сеть/сокет → данные
                                         │
                                         └─ zod.parse() ← валидация на границе
```

**Переключение транспорта = одна переменная окружения** `VITE_API_TRANSPORT`
(`demo` / `http` / `ws` / `mock`). По умолчанию `demo` — приложение запускается
**без бэкенда** на 100 users + 100 orders (CRUD + пагинация); для реального API
ставь `http`. Код фич не меняется. Добавить свой транспорт (например
`DbTransport`, который ходит в БД внутри серверного loader-а) — реализовать один
метод `request()` и подключить в `lib/api/index.ts`.

Почему валидация (`zod.parse`) живёт в repository, а не в transport: transport
остаётся «глупым» и переиспользуемым, а данные с любого источника проверяются
прежде чем попасть в приложение (корректность + безопасность).

---

## 3. Библиотеки — шпаргалки (README рядом с кодом)

У каждой библиотеки есть свой README со шпаргалкой (актуальный API + правила):

| Библиотека                          | Шпаргалка | Боевой пример |
|-------------------------------------|-----------|---------------|
| **ky** (HTTP-транспорт)             | [`lib/api/README.md`](src/lib/api/README.md) | `lib/api/http-transport.ts` |
| **TanStack Query**                  | [`lib/query/README.md`](src/lib/query/README.md) | `features/users/api/users.queries.ts` |
| **zustand**                         | [`stores/README.md`](src/stores/README.md) | `stores/auth.store.ts`, `model/user.store.ts` |
| **React Router** (роуты/layout/MW)  | [`lib/router/README.md`](src/lib/router/README.md) | `routes.ts`, `routes/layouts/protected-layout.tsx` |
| **zod**                             | [`features/users/model/README.md`](src/features/users/model/README.md) | `model/user.schema.ts`, `config/env.ts` |
| **react-hook-form** + resolvers     | [`features/users/components/README.md`](src/features/users/components/README.md) | `components/user-form.tsx` |
| **TanStack Table**                  | [`shared/ui/README.md`](src/shared/ui/README.md) | `shared/ui/data-table.tsx` |
| **date-fns**                        | [`shared/lib/README.md`](src/shared/lib/README.md) | `shared/lib/format.ts` |
| **sonner** + тема                   | [`app/README.md`](src/app/README.md) | `app/providers.tsx` |
| **shadcn/ui** + @tabler/icons       | [`components/ui/README.md`](src/components/ui/README.md) | `components/ui/*` |
| **config** (env + константы)        | [`config/README.md`](src/config/README.md) | `config/env.ts`, `config/app.config.ts` |
| **vitest / RTL / MSW**              | [`test/README.md`](src/test/README.md) | `*.test.ts(x)` рядом с кодом |

---

## 4. React Router: роуты, layouts, middleware

- **`routes.ts`** — карта: `index()`, `route()`, `layout()` (pathless-обёртка).
- **Layout + гвард** — `routes/layouts/protected-layout.tsx`: экспортирует
  `clientMiddleware = [requireAuth, withTiming]`. Middleware выполняется ДО
  loader-ов всех вложенных роутов; `requireAuth` либо редиректит на `/login`,
  либо кладёт пользователя в `context`. Loader читает его через
  `context.get(userContext)` — без повторного запроса и без prop-drilling.
- **Тонкие роуты** — роут парсит параметры, ставит `<meta>` и зовёт компоненты
  фичи. Бизнес-логики в роутах нет.

> Middleware включён флагом `future.v8_middleware` в `react-router.config.ts`.
> В SPA-режиме (`ssr: false`) используется именно `clientMiddleware`.

---

## 5. Тестирование (vitest + Testing Library + MSW)

Пять показательных примеров (запуск: `bun run test`):

1. `model/user.schema.test.ts` — чистые тесты zod-схем (быстрые).
2. `model/user.store.test.ts` — zustand-стор императивно через `getState()`.
3. `api/users.repository.test.ts` — repository с **внедрённым `MockTransport`**
   (плюс шпион-транспорт) — без сети. Демонстрирует выгоду DI.
4. `api/users.queries.test.tsx` — react-query хук против **MSW** (интеграция
   слоя данных), включая нормализацию ошибки на 500.
5. `components/user-form.test.tsx` — форма «как пользователь» через `user-event`,
   проверка валидации и успешного сабмита.

MSW-хендлеры (`test/msw/handlers.ts`) — единый источник фейкового API: их же
можно включить в браузере для frontend-first разработки (`test/msw/browser.ts`).

---

## 6. Масштабирование под размер проекта

- **Лёгкий проект.** Можно не плодить `features/*`: пишите прямо в `routes/*`,
  а данные — в одном `lib/api`. `model`/`store` подключайте по мере надобности.
- **Средний проект (этот шаблон).** Каждая бизнес-область — фича в `features/*`
  со своими `api / model / components / index.ts`. Глобальное — в `stores`,
  общее — в `shared`.
- **Сложный проект.** Добавьте слои в духе FSD: `entities/` (доменные сущности,
  переиспользуемые между фичами) и `widgets/` (композиции фич для страниц).
  Транспортный слой можно расширить (отдельные `*Transport` под gRPC/GraphQL/БД),
  репозитории дробить по агрегатам. Архитектура границ уже к этому готова.

---

## 7. Чек-лист новой фичи

1. `features/<f>/model/<f>.schema.ts` — zod-схемы и типы (`z.infer`).
2. `features/<f>/api/<f>.repository.ts` — методы через `Transport` + `zod.parse`.
3. `features/<f>/api/<f>.queries.ts` — `queryKeys`, хуки `useQuery/useMutation`.
4. (опц.) `features/<f>/model/<f>.store.ts` — UI-состояние фичи (zustand).
5. `features/<f>/components/*` — формы (RHF+zod), таблицы (TanStack Table).
6. `features/<f>/index.ts` — экспортируйте публичный API.
7. `routes/*` + `routes.ts` — тонкий роут, который зовёт фичу.
8. Рядом — тесты `*.test.ts(x)`.
