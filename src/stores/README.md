# `stores` — zustand (глобальное состояние)

Глобальные сторы приложения (auth, тема, UI-флаги), которые читают сразу
несколько фич/слоёв. UI-состояние одной фичи держи в
`features/<f>/model/*.store.ts`, а **не** здесь.

Где в проекте: [`auth.store.ts`](./auth.store.ts) (глобально),
[`features/users/model/user.store.ts`](../features/users/model/user.store.ts)
(локально для фичи).

---

## 1. Когда что использовать

| Состояние | Где хранить |
|---|---|
| Серверные данные (списки, карточки) | **TanStack Query**, не zustand |
| Глобальный клиентский стейт (auth, тема) | `stores/*.store.ts` |
| UI-стейт одной фичи (фильтры, табы, шаги) | `features/<f>/model/*.store.ts` |
| Локальный стейт одного компонента | `useState` |

---

## 2. Базовый стор

```ts
import { create } from "zustand";

interface CounterState {
  count: number;
  inc: () => void;
  reset: () => void;
}

export const useCounter = create<CounterState>((set) => ({
  count: 0,
  inc: () => set((s) => ({ count: s.count + 1 })), // функц. апдейт от прошлого стейта
  reset: () => set({ count: 0 }),
}));
```

---

## 3. Селекторы — минимум ре-рендеров (важно)

Подписывайся на **срез**, а не на весь стор:

```ts
const count = useCounter((s) => s.count);   // ✅ ререндер только при смене count
const inc   = useCounter((s) => s.inc);

const store = useCounter();                 // ❌ ререндер на любое изменение
```

Выноси переиспользуемые селекторы рядом со стором:
```ts
export const selectIsAuthenticated = (s: AuthState) => Boolean(s.token);
// usage: const isAuth = useAuthStore(selectIsAuthenticated);
```

---

## 4. `persist` — сохранение между перезагрузками

```ts
import { persist } from "zustand/middleware";

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({ token: null, user: null, signIn: (p) => set(p), signOut: () => set({ token: null, user: null }) }),
    {
      name: "auth",                                  // ключ в localStorage
      partialize: (s) => ({ token: s.token, user: s.user }), // сохраняем только нужное
    },
  ),
);
```

---

## 5. Чтение/запись ВНЕ React (ключевой паттерн)

Стор — обычный объект, его можно дёргать императивно (например из транспортного
слоя, где нет хуков):

```ts
export const getAuthToken = () => useAuthStore.getState().token;
useAuthStore.getState().signOut();          // вызвать экшен
const unsub = useAuthStore.subscribe((s) => console.log(s.token)); // подписка
```

Так [`lib/api/http-transport.ts`](../lib/api/http-transport.ts) берёт токен, не
завязываясь на React.

---

## 6. Правила

- ✅ Экшены кладём внутрь стора (логика рядом с данными), не правим стейт снаружи.
- ✅ Подписка только через селектор.
- ✅ `getState()` — для не-React кода; в компонентах используем хук.
- ❌ Не хранить производные значения — вычисляй селектором.
- ❌ Не дублировать серверные данные из Query в zustand.

> Тест стора — императивно через `getState()`, с `reset()` в `beforeEach`. Пример:
> [`user.store.test.ts`](../features/users/model/user.store.test.ts).
