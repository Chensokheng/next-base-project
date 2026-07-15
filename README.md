# Frontend Base Project

An opinionated Next.js starter that ships with a batteries-included data layer.
It exists so new features start from a consistent pattern instead of a blank
page: **TanStack Query** for data fetching, a strict **service / hooks**
separation, **global error handling** with toasts, and **react-hook-form + Zod**
forms — all demonstrated end-to-end by a small Todo domain you can copy.

## Tech stack

| Concern         | Choice                                                    |
| --------------- | --------------------------------------------------------- |
| Framework       | [Next.js 16](https://nextjs.org) (App Router, Turbopack)  |
| UI runtime      | React 19 (with the React Compiler)                        |
| Language        | TypeScript                                                |
| Styling         | Tailwind CSS v4                                            |
| Components      | Base UI / shadcn                                           |
| Data fetching   | [TanStack Query v5](https://tanstack.com/query)           |
| Forms           | react-hook-form + Zod (`@hookform/resolvers/zod`)         |
| Toasts          | sonner                                                     |
| Lint / format   | [Biome](https://biomejs.dev)                              |
| Package manager | **pnpm**                                                  |

## Getting started

**Prerequisites:** Node.js 20+ and [pnpm](https://pnpm.io/installation).

```bash
pnpm install     # install dependencies
pnpm dev         # start the dev server (Turbopack)
```

Open [http://localhost:3000](http://localhost:3000). Edit `app/page.tsx` and the
page hot-reloads.

### Scripts

| Command        | What it does                                     |
| -------------- | ------------------------------------------------ |
| `pnpm dev`     | Start the development server                     |
| `pnpm build`   | Production build                                 |
| `pnpm start`   | Serve the production build                       |
| `pnpm lint`    | Check lint + formatting with Biome (`biome check`) |
| `pnpm format`  | Auto-format the codebase (`biome format --write`) |

## Project structure

```
app/                 # Next.js App Router — pages, layout, global styles
components/
  providers.tsx      # <Providers>: QueryClientProvider + Toaster + devtools
  ui/                # shadcn / Base UI components
config/
  index.ts           # app-wide config (TanStack Query defaults, etc.)
hooks/               # React bindings — thin useQuery / useMutation wrappers
  <domain>/
    queries/         # use-get-<x>.tsx
    mutations/       # use-create-<x>.tsx
lib/
  query-client.ts    # getQueryClient() + global error handling
  errors.ts          # AppError, Result<T>, getErrorMessage()
  utils.ts           # cn() and misc helpers
service/             # the wire — plain async queryFn / mutationFn (NO React)
  <domain>/
    queries/         # get-<x>.ts
    mutations/       # create-<x>.ts
    model/           # keys.ts (query keys), schema.ts (Zod), types.ts
    mock-db.ts       # in-memory mock backend (swap for real fetch)
```

Path alias: `@/*` maps to the repo root — import shared modules via `@/…`.

## Architecture

The heart of this template is a two-layer data flow. **The UI imports only
hooks; hooks call the service; the service talks to the backend.** Keeping these
layers separate means you can swap the mock backend for real `fetch`/Supabase
calls without touching a single component.

### 1. `service/` — the wire

Plain async functions that return a `Promise`. **No React, no hooks.** These are
the exact functions you pass to `queryFn` / `mutationFn`. One file per operation,
grouped by kind (`queries/`, `mutations/`), with shared `model/` files for query
keys, Zod schemas, and types.

```ts
// service/todo/queries/get-todos.ts
export async function getTodos(): Promise<Todo[]> {
  await delay();
  return mockDb.list();
  // To go live: return fetch("/api/todos").then((r) => r.json());
}
```

### 2. `hooks/` — React bindings

Thin hooks the UI calls. Each wraps `useQuery`/`useMutation`, wiring a query key
(from `model/keys.ts`) to a service function. Mutations own their own cache side
effects (e.g. invalidation).

```ts
// hooks/todo/mutations/use-create-todo.tsx
export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTodo,
    meta: { errorMessage: "Couldn't create the todo. Please try again." },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todoKeys.lists() }),
  });
}
```

**Example flow:** `useGetTodos()` → `getTodos` (queryFn) → `todoKeys.lists()`
(key). `useCreateTodo()` mutates via `createTodo`, then invalidates
`todoKeys.lists()` so the list refetches. The reference implementation lives in
`service/todo/` + `hooks/todo/` — copy it when adding a domain.

### Error handling (global)

Errors are handled in **one place**, so nothing fails silently:

- `makeQueryClient()` wires `QueryCache` / `MutationCache` `onError`, which shows
  a **sonner** toast for any failed query or mutation.
- The message is `meta.errorMessage` if the call sets one, else the normalized
  message from `getErrorMessage()` in `lib/errors.ts`.

**The throw boundary:** the global `onError` only fires when a `queryFn`/
`mutationFn` **throws**. But we must not throw across the server→client boundary
(Next redacts messages; leak risk), and Supabase returns `{ data, error }`
instead of throwing. So the rule is:

> **Backends RETURN, the service function THROWS.** A backend hands back a
> `Result<T>` with a *safe* message; the client-side service function unwraps it
> and throws an `AppError`. The throw always happens client-side with an
> already-safe message, so the global funnel works and nothing leaks.

### Forms

Any validated form uses **react-hook-form + Zod**. The Zod schema (in
`service/<domain>/model/schema.ts`) is the single source of truth: it validates
at runtime *and* the input type is inferred from it (`z.infer`), so form, hook,
and mutationFn stay in sync. See `app/page.tsx` for the reference form.

### Query configuration

TanStack Query defaults live in `config/index.ts` (`config.query`), **not**
hardcoded in the client. Default `staleTime` is 1 minute (cache-first but
self-healing). Set it to `Number.POSITIVE_INFINITY` for never-refetch, or
override per-query in the hook.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the workflow, coding conventions,
and a step-by-step guide to adding a new domain. For deeper architectural notes,
see [CLAUDE.md](./CLAUDE.md).

## Learn more

- [Next.js Documentation](https://nextjs.org/docs)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [Zod Documentation](https://zod.dev)
- [Biome Documentation](https://biomejs.dev)
