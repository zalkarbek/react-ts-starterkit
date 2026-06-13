# `shared/lib` — date-fns (и общие хелперы)

Общие функции, переиспользуемые между фичами. Даты — через `date-fns`
(tree-shakeable: импортируем только нужные функции). Пример —
[`format.ts`](./format.ts).

---

## 1. Парсинг и форматирование

```ts
import { format, parseISO, isValid } from "date-fns";

const date = parseISO("2026-06-06T10:00:00.000Z"); // строка ISO → Date
isValid(date);                                      // защита от мусора
format(date, "PP");                                 // "Jun 6, 2026"
format(date, "dd.MM.yyyy HH:mm");                   // "06.06.2026 10:00"
```

Готовые токены-локали: `P` (дата), `PP`, `PPP`, `Pp` (дата+время). Кастомные
шаблоны: `yyyy MM dd HH mm ss EEEE`.

> В проекте обёрнуто безопасно — невалидная дата возвращает `"—"`, а не падение:
> ```ts
> export function formatDate(iso: string, pattern = "PP") {
>   const d = parseISO(iso);
>   return isValid(d) ? format(d, pattern) : "—";
> }
> ```

---

## 2. Относительное время

```ts
import { formatDistanceToNow } from "date-fns";
formatDistanceToNow(parseISO(iso), { addSuffix: true }); // "about 2 hours ago"
```

---

## 3. Арифметика и сравнение

```ts
import { addDays, subMonths, differenceInDays, isAfter, isBefore, startOfDay } from "date-fns";

addDays(new Date(), 7);
differenceInDays(parseISO(a), parseISO(b));
isAfter(parseISO(a), new Date());
startOfDay(new Date());
```

date-fns **иммутабелен** — функции возвращают новый `Date`, исходный не меняется.

---

## 4. Локализация

```ts
import { format } from "date-fns";
import { ru } from "date-fns/locale";
format(parseISO(iso), "PPP", { locale: ru }); // "6 июня 2026 г."
```

---

## 5. Правила

- ✅ Любое форматирование даты — через хелпер в `shared/lib`, не инлайнить в JSX.
- ✅ Парси входные строки `parseISO` + проверяй `isValid`.
- ✅ Импортируй точечно (`date-fns`, `date-fns/locale`) — экономит бандл.
- ❌ Не используй `new Date("строка")` для разбора ISO — бери `parseISO`.
