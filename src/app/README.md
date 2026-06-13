# `app` — оболочка приложения (композиция)

`app/` — это **каркас («shell»)**: то, что собирает приложение в единое целое и
запускает его. Здесь нет бизнес-логики (она в `features/*`) и нет технических
примитивов (они в `lib/*`). Здесь — «как всё включается».

Простое правило: **«это часть рамки приложения, а не конкретной фичи и не
переиспользуемый примитив» → сюда, в `app/`.**

---

## Что сюда писать / чего НЕ писать

| ✅ Пишем в `app/` | ❌ НЕ в `app/` (куда вместо этого) |
|---|---|
| Глобальные провайдеры (Query, тема, тосты) | Запросы к API → `features/<f>/api` |
| Стартовая инициализация (MSW, Sentry, аналитика) | Бизнес-логика фичи → `features/<f>` |
| Глобальные обработчики ошибок / fallback-UI | UI-примитив (Button, Input) → `components/ui` |
| Композиция layout-каркаса, не являющегося роутом | Роут/страница → `routes/*` |
| Подключение feature-flags, i18n-провайдера | Переиспользуемый generic-компонент → `shared/ui` |
| Глобальные слушатели (online/offline, hotkeys) | Глобальный стейт (auth) → `stores/*` |

---

## Файлы (примеры в этой папке)

### 1. `providers.tsx` — все глобальные провайдеры в одном месте
Порядок: тема → кэш Query → приложение. Клиент Query создаётся один раз через
`useState(factory)`. Здесь же — единственный `<Toaster/>` (sonner) и запуск
стартовой инициализации.

```tsx
export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(createQueryClient);

  React.useEffect(() => { void bootstrap(); }, []); // стартовая логика, один раз

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster richColors closeButton />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
```

Подключается один раз в [`root.tsx`](../root.tsx) → доступно роутам и `ErrorBoundary`.

**Новый глобальный провайдер** (i18n, feature-flags, tooltip-provider) добавляй
именно сюда, новым слоем — не плоди провайдеры по роутам.

---

### 2. `bootstrap.ts` — стартовая инициализация (что выполнить ОДИН раз)
Код, который должен отработать при запуске и не принадлежит ни одной фиче.
Идемпотентный (флаг `started`) — безопасен под React StrictMode.

```ts
let started = false;
export async function bootstrap(): Promise<void> {
  if (started) return;
  started = true;

  // 1) dev-моки API (MSW worker): нужно `npx msw init public/ --save`
  // if (import.meta.env.DEV && env.VITE_API_TRANSPORT === "mock") {
  //   const { worker } = await import("@/test/msw/browser");
  //   await worker.start({ onUnhandledRequest: "bypass" });
  // }

  // 2) мониторинг ошибок / аналитика
  // initErrorMonitoring(env.VITE_SENTRY_DSN);

  if (import.meta.env.DEV) console.debug(`[bootstrap] ready`);
}
```

Сюда же кладут: warm-up кэшей, проверку версии, регистрацию service worker,
инициализацию i18n.

---

### 3. `error-fallback.tsx` — общий fallback для ошибок
Презентационный компонент, который рендерят все `ErrorBoundary` (корневой и
фиче-уровневые). Не привязан к домену → живёт в каркасе. DRY: одна и та же
страница ошибки везде.

```tsx
export function ErrorFallback({ title, detail, onRetry }: ErrorFallbackProps) {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{detail}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
      <Button asChild><Link to={ROUTES.home}>Go home</Link></Button>
    </div>
  );
}
```

Используется в [`root.tsx`](../root.tsx):
```tsx
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  // ...вычисляем title/detail из error...
  return <ErrorFallback title={title} detail={detail} />;
}
```

Так же его можно отрендерить в `ErrorBoundary` отдельной фичи — например с
`onRetry={() => reset()}` от react-query.

---

### 4. `query-error-boundary.tsx` — фиче-уровневый error boundary + react-query
React-боундари (классовый — иначе нельзя) + `QueryErrorResetBoundary` из
react-query: при ошибке показывает `ErrorFallback`, а кнопка **Try again**
сбрасывает ошибочный запрос и рефетчит.

Запрос «подписывается» на боундари флагом `throwOnError: true`:
```ts
// в хуке фичи
export function useOrders(q = {}) {
  return useQuery({ ...ordersListOptions(q), throwOnError: true });
}
```
```tsx
// в роуте — оборачиваем только нужную секцию
<QueryErrorBoundary>
  <OrdersTable />
</QueryErrorBoundary>
```

Так ошибка валит **только свою секцию** (с retry), а не всю страницу. Это
дополняет корневой `ErrorBoundary` из `root.tsx`: глобальный ловит всё, фиче-
уровневый изолирует сбой одного блока.

> Два подхода к ошибкам сосуществуют в шаблоне: `users` — inline (`isError`
> прямо в компоненте), `orders` — через `QueryErrorBoundary`. Выбирай по месту.

---

## Примеры того, что ещё уместно в `app/`

```ts
// app/feature-flags.tsx — провайдер фиче-флагов (читают многие фичи)
export const FeatureFlagsProvider = ...;

// app/online-status.ts — глобальный слушатель сети → тост при offline
window.addEventListener("offline", () => toast.warning("Нет сети"));

// app/hotkeys.ts — глобальные горячие клавиши приложения
// app/i18n.ts — инициализация локализации, провайдер словарей
```

Все они объединяет одно: это **рамка приложения**, а не отдельная фича.

---

## Правила

- ✅ Один новый глобальный провайдер = новый слой в `providers.tsx`.
- ✅ Любая «один раз при старте» логика → `bootstrap.ts` (идемпотентно).
- ✅ Кросс-срезный UI (ошибки, пустые состояния уровня приложения) → `app/*`.
- ✅ `<Toaster/>` ровно один на приложение (уже здесь).
- ❌ Никакой доменной логики и запросов к API — это `features/*`.
- ❌ Не создавай `QueryClient` на верхнем уровне модуля — только фабрикой в `useState`.
