# `features` — бизнес-фичи (вертикальные срезы)

Каждая фича — самодостаточный «вертикальный срез»: схемы, запросы, состояние и
UI одной бизнес-области в одной папке. Здесь живёт **основная масса кода**.

В шаблоне две фичи: [`users`](./users) (эталон) и [`orders`](./orders) (вторая
фича, показывает **переиспользование** одной фичи другой).

---

## 1. Анатомия фичи (что копировать для новой)

```
features/<feature>/
├── model/                # данные и состояние
│   ├── <feature>.schema.ts   # zod-схемы + типы (z.infer) — источник правды
│   └── <feature>.store.ts    # (опц.) UI-состояние фичи на zustand
├── api/                  # доступ к данным
│   ├── <feature>.repository.ts  # запросы через Transport + zod.parse на границе
│   └── <feature>.queries.ts     # queryKeys + хуки useQuery/useMutation
├── components/           # UI фичи (формы RHF+zod, таблицы TanStack Table)
├── *.test.ts(x)          # тесты рядом с кодом
└── index.ts              # ★ ПУБЛИЧНЫЙ API — наружу только отсюда
```

Поток внутри фичи:
```
component → queries (react-query) → repository → transport → данные
                                        └─ zod.parse (валидация на границе)
```

> Полный чек-лист новой фичи — в [ARCHITECTURE.md](../../ARCHITECTURE.md), §7.

---

## 2. Правило публичного API (граница инкапсуляции)

Наружу фича отдаёт **только `index.ts`**. Остальные файлы — приватные.

```ts
import { useUsers, type User } from "@/features/users";        // ✅ публичный API
import { usersRepository } from "@/features/users/api/...";    // ❌ лезем во внутренности
```

Зачем: внутренности фичи можно свободно рефакторить, пока стабилен `index.ts`.

---

## 3. ★ Переиспользование фичи фичей (главный приём масштабирования)

`orders` строится поверх `users`: заказ хранит только `userId`, а имя клиента
берётся из фичи `users` через её публичные хуки.

**В таблице** ([`orders/components/orders-table.tsx`](./orders/components/orders-table.tsx)) —
join по `userId`:
```ts
import { useUsers } from "@/features/users"; // только публичный API

const users = useUsers();
const nameById = React.useMemo(() => {
  const map = new Map<string, string>();
  for (const u of users.data?.items ?? []) map.set(u.id, u.name);
  return map;
}, [users.data]);
// в колонке: nameById.get(order.userId) ?? order.userId
```

**В форме** ([`orders/components/order-form.tsx`](./orders/components/order-form.tsx)) —
выпадающий список клиентов:
```ts
const users = useUsers();
<select {...register("userId")}>
  {users.data?.items.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
</select>
```

Важно: каждый запрос кэшируется TanStack Query **независимо** — `users` и
`orders` не дублируют данные, а соединяются в UI по id.

---

## 4. Правило зависимостей (без циклов)

Связи между фичами должны быть **однонаправленными**:

```
orders ──▶ users        ✅  (orders знает про users)
users  ──▶ orders       ❌  (НЕЛЬЗЯ — это цикл)
```

- ✅ Фича A может зависеть от фичи B через `@/features/B` (её `index.ts`).
- ❌ Двусторонняя зависимость A↔B — запрещена (циклы, хрупкость).
- Нужно общее для обеих сторон? Вынеси в нейтральный слой: `shared/*`,
  `stores/*`, или (в больших проектах) `entities/*`.

> Циклы между фичами ловит правило `import/no-cycle` (можно включить в eslint).

---

## 5. Когда дробить на фичи

| Масштаб | Подход |
|---|---|
| Лёгкий | можно без `features/*` — писать прямо в `routes/*` |
| Средний (этот шаблон) | по фиче на бизнес-область: `users`, `orders`, … |
| Сложный | добавить `entities/*` (доменные сущности, общие для фич) и `widgets/*` (композиции фич под страницы) в духе FSD |

---

## 6. Правила

- ✅ Новый код бизнес-области → новая папка в `features/*` по анатомии выше.
- ✅ Импорт другой фичи — только через её `index.ts`.
- ✅ Связи фич однонаправленные; общее — в `shared/stores/entities`.
- ✅ Соединяй данные фич по id в UI, не вкладывай чужие типы в свои схемы.
- ❌ Не импортируй приватные файлы чужой фичи (`features/X/api/...`).
- ❌ Не создавай циклических зависимостей между фичами.
