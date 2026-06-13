# React Starter Kit 2026

Production-ready стартовый шаблон на **React 19 + React Router 7 (framework mode,
SPA)**. Feature-based архитектура, транспортно-независимый слой данных, готовые
примеры всех ключевых библиотек и тесты.

> 🗺️ Быстрая навигация «что где / куда вносить изменения» — [PROJECT_MAP.md](PROJECT_MAP.md).
> 📐 Полный гайд по структуре и «куда что писать» — в [ARCHITECTURE.md](ARCHITECTURE.md).

## Стек

| Слой        | Библиотеки |
|-------------|------------|
| UI          | React 19, Tailwind 4, shadcn/ui, @tabler/icons-react, sonner |
| Роутинг     | react-router 7 (`clientMiddleware`, layouts), @react-router/node |
| Данные      | TanStack Query, **ky** (за абстракцией `Transport`), zod (валидация границ) |
| Формы       | react-hook-form + @hookform/resolvers + zod |
| Таблицы     | TanStack Table |
| Состояние   | zustand (глобальное + по фичам) |
| Утилиты     | date-fns |
| Тесты       | vitest, @testing-library/react, @testing-library/user-event, MSW |

## Быстрый старт

```bash
bun install
cp .env.example .env        # при необходимости поправьте переменные
bun run dev                 # http://localhost:5173
```

Хотите запустить **без бэкенда**? Поставьте в `.env`:
`VITE_API_TRANSPORT=mock` — данные берутся из памяти.

## Скрипты

```bash
bun run dev          # дев-сервер
bun run build        # production-сборка
bun run typecheck    # react-router typegen + tsc
bun run lint         # eslint
bun run test         # vitest (один прогон)
bun run test:watch   # vitest в watch-режиме
bun run coverage     # покрытие (v8)
```

## Что внутри (примеры)

- **Транспортный слой** `src/lib/api` — единый интерфейс `Transport` и три
  реализации (HTTP/ky, WebSocket, in-memory). Переключение — переменной `.env`.
- **Фича `users`** `src/features/users` — эталонный вертикальный срез:
  zod-схемы → repository → react-query хуки → форма (RHF+zod) → таблица (TanStack Table).
- **Роуты/Layout/Middleware** — защищённая зона `/users` за `clientMiddleware`
  (auth-гвард), тонкие роут-модули, `ErrorBoundary`.
- **Тесты** — 5 примеров: схемы, store, repository (DI), query-хуки (MSW), форма.

## Шпаргалки по библиотекам (README рядом с кодом)

| Тема | Где |
|---|---|
| ky (HTTP-транспорт) | [`src/lib/api/README.md`](src/lib/api/README.md) |
| TanStack Query | [`src/lib/query/README.md`](src/lib/query/README.md) |
| zustand | [`src/stores/README.md`](src/stores/README.md) |
| React Router (роуты/layout/middleware) | [`src/lib/router/README.md`](src/lib/router/README.md) |
| zod | [`src/features/users/model/README.md`](src/features/users/model/README.md) |
| react-hook-form + zod | [`src/features/users/components/README.md`](src/features/users/components/README.md) |
| TanStack Table | [`src/shared/ui/README.md`](src/shared/ui/README.md) |
| date-fns | [`src/shared/lib/README.md`](src/shared/lib/README.md) |
| sonner + тема | [`src/app/README.md`](src/app/README.md) |
| shadcn/ui + @tabler/icons | [`src/components/ui/README.md`](src/components/ui/README.md) |
| config (env + константы) | [`src/config/README.md`](src/config/README.md) |
| app (оболочка: провайдеры/bootstrap/ошибки) | [`src/app/README.md`](src/app/README.md) |
| features (анатомия + переиспользование фич) | [`src/features/README.md`](src/features/README.md) |
| vitest + Testing Library + MSW | [`src/test/README.md`](src/test/README.md) |

## Структура (кратко)

```
src/
├── app/         # провайдеры
├── config/      # env (zod) + константы
├── lib/         # api (транспорт), query, router, utils
├── shared/      # переиспользуемые ui/lib
├── stores/      # глобальные zustand-сторы
├── features/    # бизнес-фичи (api/model/components/index.ts)
├── routes/      # роуты и layouts
└── test/        # MSW, setup, утилиты
```

Подробности и шпаргалка «куда что писать» → [ARCHITECTURE.md](ARCHITECTURE.md).
