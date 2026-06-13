# `lib/api` — транспортный слой и работа с **ky**

Боевой пример использования ky — [`http-transport.ts`](./http-transport.ts).
Ниже — шпаргалка «как правильно» под версию из проекта (`ky@2.0.2`).

---

## 1. Создание инстанса (один на приложение)

```ts
import ky from "ky";

const api = ky.create({
  prefix: "https://api.example.com",      // склеивает путь; вход — без ведущего "/"
  timeout: 15_000,                        // таймаут на запрос (мс)
  retry: { limit: 2, methods: ["get"] },  // ретраи только для идемпотентных GET
  headers: { "X-App": "starter-kit" },    // дефолтные заголовки
});
```

`prefix` подставляет базовый путь, поэтому путь запроса НЕ должен начинаться со
`/` (в транспорте это гарантирует `normalizePath`). Если нужна стандартная
резолюция URL — используй `baseUrl`.

---

## 2. Хуки — принимают один объект `state`

```ts
ky.create({
  hooks: {
    // Подставляем токен на КАЖДЫЙ запрос (фичи о токенах не знают)
    beforeRequest: [
      ({ request }) => {
        const token = getAuthToken();
        if (token) request.headers.set("Authorization", `Bearer ${token}`);
      },
    ],
    // Глобальная реакция на 401
    afterResponse: [
      ({ response }) => {
        if (response.status === 401) signOut();
      },
    ],
    // (опц.) лог/трансформация ошибки до её выброса
    beforeError: [(error) => error],
  },
});
```

---

## 3. Запросы и парсинг тела

```ts
// GET + автопарс JSON
const user = await api.get("users/1").json<User>();

// POST с JSON-телом (Content-Type ky проставит сам)
const created = await api.post("users", { json: { name: "Ada" } }).json<User>();

// query-строка: searchParams принимает объект | URLSearchParams
await api.get("users", { searchParams: { page: 1, q: "ada" } }).json();

// отмена запроса (TanStack Query прокидывает signal автоматически)
await api.get("users", { signal: controller.signal }).json();

// пустое тело (204): .json() упадёт — читаем безопасно
const res = await api.delete("users/1");
const body = res.status === 204 ? undefined : await res.json();
```

> В `Transport.request()` парсинг универсальный: `204 → undefined`, иначе
> `text → JSON.parse`. Безопасно для любых ответов.

---

## 4. Обработка ошибок

```ts
import { HTTPError, TimeoutError } from "ky";

try {
  await api.get("users/1").json();
} catch (error) {
  if (error instanceof HTTPError) {
    error.response.status; // 404, 500, ...
    const body = error.data; // тело ответа (уже распарсено ky)
  } else if (error instanceof TimeoutError) {
    // таймаут
  } else if (error instanceof DOMException && error.name === "AbortError") {
    throw error; // отмена — пробрасываем, чтобы react-query счёл это cancel
  }
}
```

В шаблоне всё это нормализуется в единый [`ApiError`](./api-error.ts) (функция
`toApiError` в `http-transport.ts`): UI и react-query всегда видят одну форму
ошибки — `status`, `code`, `body`, геттеры `isClientError/isServerError/isUnauthorized`.

---

## 5. Главный принцип

Фичи **не импортируют ky напрямую** — только интерфейс
[`Transport`](./transport.types.ts). ky живёт исключительно в
`http-transport.ts`. Замена ky на fetch/axios или переход на WebSocket — правка
одного файла, остальной код не трогается.

```
feature.repository → Transport (интерфейс) → HttpTransport (ky)   ← менять только тут
```
