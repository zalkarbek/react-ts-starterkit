# `components/ui` — shadcn/ui (+ @tabler/icons-react)

UI-примитивы дизайн-системы. Это **не** обычная npm-библиотека: shadcn копирует
исходники компонентов прямо в проект — ты ими владеешь и можешь править. CLI
ставит сюда по пути из [`components.json`](../../../components.json)
(`aliases.ui = @/components/ui`).

Здесь уже есть: [`button.tsx`](./button.tsx), [`sonner.tsx`](./sonner.tsx),
[`file-upload.tsx`](./file-upload.tsx).

---

## 1. Добавить компонент

```bash
npx shadcn@latest add input select label dialog dropdown-menu table
```

Файлы появятся в `src/components/ui/*`. Стиль/тема/иконки берутся из
`components.json` (`style: radix-nova`, `baseColor: neutral`, `iconLibrary: tabler`).

Кастомные реестры тоже настроены в `components.json` (`@shadcnblocks`, `@diceui`):
```bash
npx shadcn@latest add @diceui/<name>
```

---

## 2. Использование + `cn()`

```tsx
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils"; // clsx + tailwind-merge: безопасно склеивает классы

<Button variant="ghost" size="sm" className={cn("w-full", isActive && "ring-2")}>
  Save
</Button>
```

`cn()` — единственный правильный способ объединять классы: `tailwind-merge`
снимает конфликты (`px-2 px-4` → `px-4`).

---

## 3. Варианты — `class-variance-authority` (cva)

shadcn-компоненты описывают варианты через cva. Свой компонент — тем же паттерном:

```ts
import { cva, type VariantProps } from "class-variance-authority";

const badge = cva("inline-flex items-center rounded-md px-2 py-1 text-xs", {
  variants: {
    tone: { default: "bg-muted", success: "bg-green-100 text-green-800", danger: "bg-destructive/10 text-destructive" },
  },
  defaultVariants: { tone: "default" },
});

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badge>;
export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}
```

---

## 4. Иконки — @tabler/icons-react

```tsx
import { IconCircleCheck, IconLoader } from "@tabler/icons-react";

<IconCircleCheck className="size-4" />
<IconLoader className="size-4 animate-spin" />
```

Размер — через Tailwind (`size-4`), цвет наследуется (`currentColor`). Пример
интеграции иконок в компонент — [`sonner.tsx`](./sonner.tsx).

---

## 5. Тема и токены

Цвета берутся из CSS-переменных (`--primary`, `--muted`, `--destructive`, …),
объявленных в [`app.css`](../../app.css). Используй семантические классы
(`bg-primary`, `text-muted-foreground`), а не хардкод-цвета — тогда тёмная тема и
ребрендинг работают сами.

---

## 6. Правила

- ✅ Примитивы держим в `components/ui` (так их ждёт CLI); доменные обёртки — в
  `shared/ui` или в фиче.
- ✅ Классы склеиваем только через `cn()`.
- ✅ Варианты — через `cva`, а не `if`-цепочки со строками классов.
- ✅ Цвета — семантические токены темы, не сырые hex/`bg-blue-500`.
- ✅ Эти файлы можно править под себя — это твой код, не зависимость.
- ❌ Не дублируй один и тот же примитив — переиспользуй существующий.
