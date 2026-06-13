# `model` — zod (схемы, типы, валидация)

zod — **единый источник правды** для форм данных фичи. Описываем схему, типы
**выводим** из неё (`z.infer`) — тип и рантайм-проверка никогда не расходятся.

Где в проекте: [`user.schema.ts`](./user.schema.ts) (схемы фичи),
[`config/env.ts`](../../../config/env.ts) (валидация переменных окружения).

---

## 1. Схема → тип (никаких ручных interface)

```ts
import { z } from "zod";

export const userSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  email: z.email(),                 // встроенный формат email
  role: z.enum(["admin", "member", "viewer"]),
  createdAt: z.iso.datetime(),      // ISO-дата-время
});

export type User = z.infer<typeof userSchema>; // тип выводится из схемы
```

Частые билдеры: `z.string()`, `z.number().int().positive()`, `z.boolean()`,
`z.array(...)`, `z.enum([...])`, `z.url()`, `z.uuid()`, `z.literal(...)`,
`z.union([...])`, `.optional()`, `.nullable()`, `.default(...)`, `.min/max()`.

---

## 2. Производные схемы (DRY)

```ts
export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"), // кастомное сообщение
  email: z.email("Enter a valid email"),
  role: z.enum(["admin", "member", "viewer"]),
});

export const updateUserSchema = createUserSchema.partial(); // все поля опциональны
```

Полезно: `.pick({...})`, `.omit({...})`, `.extend({...})`, `.partial()`,
`.merge(other)` — не дублируй поля между схемами.

---

## 3. Валидация: `parse` vs `safeParse`

```ts
const user = userSchema.parse(data);        // вернёт типизированное либо БРОСИТ ZodError
const res  = userSchema.safeParse(data);    // { success, data } | { success, error }
if (!res.success) res.error.issues;         // массив проблем
```

- **`parse`** — на границе данных (в repository): «или валидно, или ошибка».
- **`safeParse`** — где ошибку нужно показать (формы, env).

Группировка ошибок по полям:
```ts
import { z } from "zod";
const byField = z.flattenError(res.error).fieldErrors; // { email: ["..."] }
```

---

## 4. Две роли в проекте

**а) Граница API** — валидируем ответ перед попаданием в приложение
([`users.repository.ts`](../api/users.repository.ts)):
```ts
return userListSchema.parse(await http.request({ method: "GET", path: "users" }));
```

**б) Формы** — та же схема валидирует ввод через `zodResolver`
([`../components/user-form.tsx`](../components/user-form.tsx)).

Одна схема → и сеть, и форма проверяются одинаково.

---

## 5. Правила

- ✅ Тип всегда `z.infer<typeof schema>` — не пиши `interface` руками.
- ✅ Валидируй ВСЕ внешние данные (API, env, query-параметры, localStorage).
- ✅ Кастомные тексты ошибок — вторым аргументом билдера (для форм).
- ✅ Переиспользуй через `pick/omit/extend/partial`, а не copy-paste.
- ❌ Не доверяй данным с бэкенда без `parse` на границе.

> Тест схем — чистый и быстрый: [`user.schema.test.ts`](./user.schema.test.ts).
