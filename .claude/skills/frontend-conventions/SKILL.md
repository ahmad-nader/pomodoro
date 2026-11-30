---
name: frontend-conventions
description: Project coding rules for React/Next.js code in this repo — prefer existing packages over hand-written code, use the project's component library (ask before adding another), avoid unnecessary useEffect, fetch data with TanStack Query wrapped in custom hooks, and keep one component per file. Use whenever writing or refactoring components, hooks, or client-side data fetching.
---

# Frontend Conventions

Follow these rules whenever you write or change React code in this project.

## 1. Don't write from scratch what a package already does

- Before implementing any non-trivial logic (timers, date handling, forms, data fetching, charts, etc.), check whether an SDK or package already solves it. If it does, use it.
- Check `package.json` first — the project may already depend on something suitable (e.g. `react-timer-hook` for timers, `recharts` for charts, `zod` for validation).

## 2. Use the project's component library

- UI should be built from the project's component library and the primitives in `src/components/ui/`.
- If a component is needed and the library doesn't have it:
  - **Small and maintenance-free** (a styled wrapper, a simple badge, a divider): write it yourself in `src/components/ui/`.
  - **Anything else** (date pickers, comboboxes, dialogs, toasts, data tables, anything with accessibility or positioning complexity): **stop and ask the user** whether to install another library that provides it. Name the candidate library and what it would be used for. Do not install it without approval.

## 3. No unnecessary `useEffect`

- `useEffect` is only for synchronizing with something outside React (subscriptions, DOM APIs, browser storage events, third-party widgets) when there is no better alternative.
- Do **not** use it to:
  - derive state from props/state → compute during render, or `useMemo` if expensive
  - respond to user events → do the work in the event handler
  - fetch data → use TanStack Query (see below)
  - reset state when a prop changes → use a `key`
- Prefer `useMemo` for derived values and `useCallback` for stable callbacks passed to children or hooks.

## 4. API calls go through TanStack Query, wrapped in custom hooks

- All client-side API calls use `@tanstack/react-query` (`useQuery` / `useMutation`). Never call `fetch` directly inside a component.
- Wrap every query/mutation in a custom hook named for what it does, e.g. `useSessions()`, `useDailyStats(range)`, `useCreateSession()`.
- Keep query keys centralized and consistent per resource (e.g. `["sessions", ...]`) so mutations can invalidate them.
- Mutations invalidate or optimistically update the relevant queries in their `onSuccess` / `onMutate`.
- Components consume only the custom hook — they don't know about URLs or query keys.

```ts
// hooks/use-sessions.ts
export function useSessions() {
  return useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const res = await fetch("/api/sessions");
      if (!res.ok) throw new Error("Failed to load sessions");
      return SessionsSchema.parse(await res.json());
    },
  });
}
```

## 5. One component per file

- Each file exports exactly one component.
- A smaller helper component may live in the same file **only if** it is used by that file's component and nowhere else.
- As soon as a helper component is needed in a second place, move it to its own file.
