# `lib/router` — React Router (роуты, layouts, middleware)

React Router 7, framework mode, SPA (`ssr: false`). Конфиг-роутинг + middleware
включён флагом `future.v8_middleware` в
[`react-router.config.ts`](../../../react-router.config.ts).

Где в проекте: карта роутов — [`routes.ts`](../../routes.ts); layout с гвардом —
[`routes/layouts/protected-layout.tsx`](../../routes/layouts/protected-layout.tsx);
middleware/context — [`middleware.ts`](./middleware.ts), [`context.ts`](./context.ts).

---

## 1. Карта роутов — `routes.ts`

```ts
export default [
  index("./routes/home.tsx"),                  // "/"
  route("about", "./routes/about.tsx"),        // "/about"
  route("login", "./routes/login.tsx"),

  layout("./routes/layouts/protected-layout.tsx", [ // pathless-обёртка с <Outlet/>
    route("users", "./routes/users/users.tsx"),
    route("users/:id", "./routes/users/users.$id.tsx"),
  ]),
] satisfies RouteConfig;
```

- `index()` — дочерний по умолчанию; `route(path, file)` — путь+модуль;
  `layout(file, children)` — обёртка без своего пути (общий каркас + гвард).

---

## 2. Экспорты роут-модуля

```ts
export function meta() { return [{ title: "Users" }]; }     // <title>/<meta>
export function clientLoader({ params, context }) { ... }    // данные ДО рендера (SPA)
export const clientMiddleware = [requireAuth];               // выполняется ДО loader-ов
export default function Page({ loaderData, params }: Route.ComponentProps) { ... }
export function ErrorBoundary() { ... }                      // ловит ошибки/throw Response
```

Типы генерируются: `import type { Route } from "./+types/<имя>"`
(`bun run typecheck` запускает `react-router typegen`).

---

## 3. Middleware + context (гварды)

`clientMiddleware` выполняется **до** loader-ов своего и вложенных роутов. Может
оборвать навигацию (`throw redirect`) или положить данные в `context` для
loader-ов вниз по дереву — без prop-drilling и глобалов.

**context.ts** — типобезопасный контейнер на навигацию:
```ts
import { createContext } from "react-router";
export const userContext = createContext<AuthUser | null>(null);
```

**middleware.ts** — гвард:
```ts
import { redirect, type MiddlewareFunction } from "react-router";

export const requireAuth: MiddlewareFunction = ({ request, context }, next) => {
  const { token, user } = useAuthStore.getState();
  if (!token || !user) {
    const from = new URL(request.url).pathname;
    throw redirect(`/login?from=${encodeURIComponent(from)}`);
  }
  context.set(userContext, user); // прокидываем вниз
  return next();                  // продолжить цепочку → loader
};
```

**Использование в layout-роуте:**
```ts
export const clientMiddleware = [requireAuth, withTiming]; // порядок = порядок выполнения

export function clientLoader({ context }: Route.ClientLoaderArgs) {
  return { user: context.get(userContext) }; // читаем то, что положил requireAuth
}
```

«After»-логика (после loader-а) — оберни `next()`:
```ts
export const withTiming: MiddlewareFunction = async ({ request }, next) => {
  const start = performance.now();
  const result = await next();
  console.debug(`${new URL(request.url).pathname} — ${performance.now() - start}ms`);
  return result;
};
```

---

## 4. Вложенные layouts + стекинг middleware (масштабирование)

Layouts вкладываются друг в друга, а middleware **накапливается** сверху вниз.
Аутентификацию делаем один раз на верхнем layout, авторизацию (роли) — на
вложенном. Так гварды не дублируются по страницам.

```ts
// routes.ts
layout("./routes/layouts/protected-layout.tsx", [   // clientMiddleware: [requireAuth]
  route("users", "./routes/users/users.tsx"),
  route("orders", "./routes/orders/orders.tsx"),

  layout("./routes/layouts/admin-layout.tsx", [      // clientMiddleware: [requireRole("admin")]
    route("admin/settings", "./routes/admin/settings.tsx"),
  ]),
]),
```

Порядок выполнения для `/admin/settings`:
```
requireAuth (protected)  →  requireRole("admin") (admin)  →  loader страницы
   ставит userContext         читает userContext
```
`requireRole` запускается уже после `requireAuth`, поэтому пользователь есть в
`context`. Не-admin получает 403 от ролевого гварда → его ловит ближайший
`ErrorBoundary`. Страница `admin/settings.tsx` **своего гварда не имеет** —
доступ обеспечивают два layout-а над ней.

### Middleware-фабрика (параметризованный гвард)

```ts
export function requireRole(role: string): MiddlewareFunction {
  return ({ context }, next) => {
    const user = context.get(userContext) ?? useAuthStore.getState().user;
    if (!user?.roles.includes(role)) {
      throw new Response("Forbidden", { status: 403, statusText: "Forbidden" });
    }
    return next();
  };
}
// применение: export const clientMiddleware = [requireRole("admin")];
```

### Pathless `layout()` vs префиксный `route(prefix, …, children)`

| Нужно | Как |
|---|---|
| Общий каркас/гвард **без** сегмента в URL | `layout("./…/x-layout.tsx", [ … ])` |
| Общий каркас **и** префикс пути (`/settings/*`) | `route("settings", "./…/settings-layout.tsx", [ index(...), route("security", ...) ])` |

`index(...)` внутри layout — страница по умолчанию для этого участка
(рендерится на самом `/settings`). В sub-навигации для index-ссылки ставь
`<NavLink to="/settings" end>` — иначе она будет «активной» и на дочерних путях.

> Оба варианта реализованы в шаблоне: pathless — `routes/layouts/admin-layout.tsx`,
> префиксный — `routes/settings/settings-layout.tsx` (index `profile.tsx` +
> `security.tsx`).

---

## 5. Breadcrumbs из дерева роутов (`handle` + `useMatches`)

Масштабируемые хлебные крошки без ручной настройки на каждой странице. Роут
объявляет свой ярлык через `handle`, а компонент собирает их из активной цепочки
совпадений:

```ts
// в роут-модуле:
export const handle = { breadcrumb: "Users" };
```

```tsx
// shared/ui/breadcrumbs.tsx
const matches = useMatches();                 // активная цепочка роутов
const crumbs = matches.filter((m) => hasBreadcrumb(m.handle));
// рендерим <Link to={m.pathname}>{m.handle.breadcrumb}</Link> для каждого
```

Добавил вложенный роут с `handle` → крошка появляется сама. `handle` — это
произвольные метаданные роута (не только breadcrumb: туда же кладут заголовки
секций, флаги layout-а и т.п.). Рендерится один раз в
[`protected-layout.tsx`](../../routes/layouts/protected-layout.tsx).

---

## 6. Навигация и параметры (в компонентах)

```ts
<Link to={ROUTES.users}>Users</Link>
const navigate = useNavigate();      navigate(ROUTES.user(id), { replace: true });
const [params] = useSearchParams();  params.get("from");
```

Пути не хардкодим строками — берём из `ROUTES` ([`config/app.config.ts`](../../config/app.config.ts)).

---

## 7. Обработка ошибок

```ts
export function ErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error)) return <p>{error.status} — {error.data}</p>; // throw new Response(...)
  return <p>Unexpected error</p>;
}
```

Корневой `ErrorBoundary` — в [`root.tsx`](../../root.tsx) (страховка от белого экрана).

---

## 8. Правила

- ✅ Роуты тонкие: params + `<meta>` + вызов компонентов фичи. Логика — в `features/*`.
- ✅ Доступ закрывай `clientMiddleware` на layout-роуте, а не проверками в каждом компоненте.
- ✅ Аутентификация — на верхнем layout, авторизация (роли) — на вложенном (стекинг гвардов).
- ✅ Повторяющийся гвард делай фабрикой (`requireRole(role)`), а не копипастой.
- ✅ Данные между middleware и loader передавай через `context`, не через глобалы.
- ✅ Breadcrumbs/метаданные секций — через `handle` + `useMatches`, не вручную на странице.
- ❌ Не хардкодь пути строками — используй `ROUTES`.
