# CLAUDE.md

Guidance for working in this repository.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19
- TypeScript, Tailwind CSS v4, Base UI / shadcn components
- Biome for lint + format (`pnpm lint`, `pnpm format`)
- **Package manager: pnpm** (not npm/yarn)
- Data fetching: **TanStack Query v5** (`@tanstack/react-query`)
- Path alias: `@/*` → repo root

## TanStack Query pattern

Data access is split into two layers. Always follow this separation.

### `service/` — the wire (queryFn / mutationFn)

Plain async functions that talk to the backend. **No React, no hooks here.**
Organized one folder per domain, one file per operation:

```
service/<domain>/
  types.ts        # domain types (Todo, CreateTodoInput, …)
  keys.ts         # query key factory (todoKeys)
  get-<x>.ts      # a queryFn:    async () => Promise<T>
  create-<x>.ts   # a mutationFn: async (input) => Promise<T>
```

- Each file exports a single async function that returns a Promise.
- These are the functions passed to `queryFn` / `mutationFn` — nothing else.
- Currently mocked via `mock-db.ts` (in-memory + `delay()`). To go live, replace
  the function body with a real `fetch` — hooks and UI stay unchanged.
- Query keys live in `keys.ts` as a factory object so query and invalidation
  sites share the exact same key.

### `hooks/` — React bindings (useQuery / useMutation)

Thin hooks the UI calls. One file per hook, `use-<action>.tsx`, mirroring the
service folder:

```
hooks/<domain>/
  use-get-<x>.tsx     # wraps useQuery,  queryFn = service fn
  use-create-<x>.tsx  # wraps useMutation, mutationFn = service fn
```

- Hooks stay thin: query key + service function + query/mutation options.
- Mutations own their cache side effects (e.g. `invalidateQueries` in
  `onSuccess`) using the shared `keys.ts` factory.
- The UI imports **only** these hooks — never `service/` directly.

### Example flow

`useGetTodos()` (hook) → `getTodos` (service queryFn) → `todoKeys.lists()` (key).
`useCreateTodo()` mutates via `createTodo`, then invalidates `todoKeys.lists()`.
See `service/todo/` + `hooks/todo/` for the reference implementation.

### Provider setup (already wired)

- `lib/query-client.ts` — `getQueryClient()` (server-fresh / browser-singleton).
- `components/providers.tsx` — `<Providers>` with `QueryClientProvider` + devtools.
- Mounted once in `app/layout.tsx`.

We deliberately use the browser singleton, **not** `useState(() => new QueryClient())`.
Both keep the cache stable across renders, but the singleton also makes a fresh
client per request on the server (so requests don't share a cache) and avoids a
Suspense edge case — it's the TanStack App Router recommendation.

### Adding a new domain

1. `service/<domain>/`: add `types.ts`, `keys.ts`, and one file per operation.
2. `hooks/<domain>/`: add one `use-*.tsx` hook per operation wrapping the service fn.
3. Call the hooks from components. Never call `service/` from the UI.

## Conventions

- Run `pnpm lint` / `pnpm format` before finishing; Biome enforces semicolons,
  double quotes, and import sorting.
- Import shared things via the `@/` alias.
