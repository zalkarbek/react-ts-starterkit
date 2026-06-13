# `config` — окружение и константы приложения

Вся конфигурация в одном месте: переменные окружения (валидируются zod) и
статические константы. Никаких «магических» строк/чисел и обращений к
`import.meta.env` по всему коду.

- [`env.ts`](./env.ts) — типобезопасный, провалидированный объект окружения.
- [`app.config.ts`](./app.config.ts) — константы, дефолты, пути роутов (`ROUTES`).

---

## 1. `env.ts` — валидируем окружение один раз

`import.meta.env` читаем **только здесь**, парсим zod-схемой → падаем на старте
при кривом конфиге, а не где-то в глубине компонента.

```ts
import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.url().default("http://localhost:3000/api"),
  VITE_API_TRANSPORT: z.enum(["http", "ws", "mock"]).default("http"),
  VITE_WS_URL: z.string().optional(),
});

const parsed = envSchema.safeParse(import.meta.env);
if (!parsed.success) {
  console.error("❌ Invalid env:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables.");
}
export const env = Object.freeze(parsed.data); // типизировано + autocomplete
```

Использование везде: `import { env } from "@/config/env"` → `env.VITE_API_URL`.

> **Vite:** клиентские переменные ОБЯЗАНЫ начинаться с `VITE_`. Дефолты — в схеме.
> Шаблон значений — в [`.env.example`](../../.env.example) (копируется в `.env`).

---

## 2. `app.config.ts` — константы и пути

```ts
export const APP_CONFIG = {
  name: "React Starter Kit",
  defaultPageSize: 20,
  query: { staleTime: 30_000, gcTime: 5 * 60_000, retry: 2 },
} as const;

export const ROUTES = {
  home: "/",
  login: "/login",
  users: "/users",
  user: (id: string | number) => `/users/${String(id)}`, // параметризованный путь
} as const;
```

`as const` → литеральные типы и неизменяемость. `ROUTES` импортируем в `<Link>`,
`navigate()`, middleware — пути не хардкодим строками.

```ts
import { ROUTES } from "@/config/app.config";
<Link to={ROUTES.users} />;     navigate(ROUTES.user(id));
```

---

## 3. Что куда

| Значение | Где |
|---|---|
| Секрет/то, что меняется по окружениям (URL API, режим транспорта) | `env.ts` (через `.env`) |
| Несекретная константа (размер страницы, staleTime, имя) | `app.config.ts` |
| Путь роута | `ROUTES` в `app.config.ts` |
| Фиче-специфичная константа | рядом с фичей (`features/<f>/...`) |

---

## 4. Правила

- ✅ `import.meta.env` читаем только в `env.ts`; всё остальное берёт `env`.
- ✅ Любую новую переменную добавляй в `envSchema` (+ в `.env.example`).
- ✅ Пути роутов — только через `ROUTES`, не строками.
- ✅ Дефолты для не-обязательных переменных задавай в схеме.
- ❌ Не клади секреты в `app.config.ts` — он попадает в бандл как есть.
- ❌ Не разбрасывай магические числа по компонентам — выноси в `APP_CONFIG`.
