# `components` — react-hook-form + zod (формы)

Формы: `react-hook-form` (состояние/валидация) + `@hookform/resolvers/zod`
(валидация той же zod-схемой, что и API) + сабмит через мутацию TanStack Query.

Где в проекте: [`user-form.tsx`](./user-form.tsx); схема —
[`../model/user.schema.ts`](../model/user.schema.ts).

---

## 1. Каркас формы

```ts
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const form = useForm<CreateUserInput>({
  resolver: zodResolver(createUserSchema), // ← валидация zod-схемой
  defaultValues: { name: "", email: "", role: "member" }, // всегда задавай дефолты
  mode: "onTouched",                       // когда валидировать: onSubmit|onBlur|onChange|onTouched
});

const { register, handleSubmit, reset, control, formState: { errors, isSubmitting } } = form;
```

Тип формы (`CreateUserInput`) выведен из zod-схемы — поля и валидация всегда совпадают.

---

## 2. Регистрация полей + ошибки (доступно)

```tsx
<label htmlFor="email">Email</label>
<input
  id="email"
  aria-invalid={Boolean(errors.email)}
  aria-describedby={errors.email ? "email-error" : undefined}
  {...register("email")}
/>
{errors.email && <p id="email-error">{errors.email.message}</p>}
```

`register` подключает нативный input. Ошибки берём из `formState.errors.<field>.message`
(тексты приходят из zod-схемы).

---

## 3. Сабмит → мутация

```tsx
const createUser = useCreateUser(); // мутация TanStack Query

const onSubmit = handleSubmit(async (values) => { // values уже провалидированы и типизированы
  await createUser.mutateAsync(values);
  reset();
});

// `void` приводит возвращаемый Promise к типу void для DOM onSubmit
<form onSubmit={(e) => void onSubmit(e)} noValidate>...</form>
<button type="submit" disabled={isSubmitting}>Create</button>
```

Логики запроса в форме нет — она делегирует мутации (`features/*/api/*.queries.ts`).

---

## 4. Контролируемые компоненты — `Controller`

Для UI-китов (shadcn Select, datepicker), которые не работают с `register`:

```tsx
import { Controller } from "react-hook-form";

<Controller
  control={control}
  name="role"
  render={({ field }) => (
    <Select value={field.value} onValueChange={field.onChange}>...</Select>
  )}
/>
```

---

## 5. Редактирование (предзаполнение)

```ts
// загрузили данные → подставили в форму
useEffect(() => { if (user) reset(user); }, [user, reset]);
```

Серверные ошибки полей — в форму через `setError`:
```ts
form.setError("email", { message: "Email already taken" });
```

---

## 6. Правила

- ✅ Одна zod-схема и для формы (`zodResolver`), и для запроса (repository).
- ✅ Тип формы — `z.infer` из схемы, не пиши руками.
- ✅ Всегда задавай `defaultValues` (поля остаются controlled, типы точные).
- ✅ Доступность: `<label htmlFor>`, `aria-invalid`, `aria-describedby`.
- ✅ Сабмит делегируй мутации; не зови ky/fetch из компонента формы.
- ❌ Не валидируй вручную — это работа zod-схемы.

> Тест формы «как пользователь» (user-event + MSW):
> [`user-form.test.tsx`](./user-form.test.tsx).
