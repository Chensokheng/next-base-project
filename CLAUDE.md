# CLAUDE.md

Guidance for working in this repository.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19
- TypeScript, Tailwind CSS v4, Base UI / shadcn components
- Biome for lint + format (`pnpm lint`, `pnpm format`)
- **Package manager: pnpm** (not npm/yarn)
- Data fetching: **TanStack Query v5** (`@tanstack/react-query`).
  Default `staleTime: Infinity` — queries serve from cache and only refetch when
  explicitly invalidated (e.g. by a mutation). Override per-query when needed.
- Path alias: `@/*` → repo root

## TanStack Query pattern

Data access is split into two layers. Always follow this separation.

### `service/` — the wire (queryFn / mutationFn)

Plain async functions that talk to the backend. **No React, no hooks here.**
Organized one folder per domain, then split by kind — `queries/`, `mutations/`,
and `model/` — one file per operation:

```
service/<domain>/
  queries/
    get-<x>.ts      # a queryFn:    async () => Promise<T>
  mutations/
    create-<x>.ts   # a mutationFn: async (input) => Promise<T>
  model/
    keys.ts         # query key factory (todoKeys)
    schema.ts       # Zod schema + inferred input types
    types.ts        # domain types (Todo, …)
  mock-db.ts        # mock backend (swap for real fetch later)
```

- Each operation file exports a single async function that returns a Promise.
- These are the functions passed to `queryFn` / `mutationFn` — nothing else.
- Currently mocked via `mock-db.ts` (in-memory + `delay()`). To go live, replace
  the function body with a real `fetch` — hooks and UI stay unchanged.
- `model/keys.ts` holds the query key factory so query and invalidation sites
  share the exact same key.

### `hooks/` — React bindings (useQuery / useMutation)

Thin hooks the UI calls, one file per hook (`use-<action>.tsx`), mirroring the
service split with `queries/` and `mutations/`:

```
hooks/<domain>/
  queries/
    use-get-<x>.tsx     # wraps useQuery,  queryFn = service fn
  mutations/
    use-create-<x>.tsx  # wraps useMutation, mutationFn = service fn
```

- Hooks stay thin: query key + service function + query/mutation options.
- Mutations own their cache side effects (e.g. `invalidateQueries` in
  `onSuccess`) using the shared `model/keys.ts` factory.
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

1. `service/<domain>/`: add `model/` (`keys.ts`, `schema.ts`, `types.ts`), then a
   file per operation under `queries/` or `mutations/`, plus `mock-db.ts`.
2. `hooks/<domain>/`: add one `use-*.tsx` hook per operation under `queries/` or
   `mutations/`, wrapping the service fn.
3. Call the hooks from components. Never call `service/` from the UI.

## Forms

Any form that needs validation uses **react-hook-form + Zod** (`@hookform/resolvers/zod`).

- Define a **Zod schema** as the single source of truth. Infer the input type
  from it (`z.infer`) so the form, hook, and mutationFn stay in sync — don't hand-
  write a parallel input interface.
- Colocate the schema with its domain in `service/<domain>/model/schema.ts`. The
  domain's `model/types.ts` re-exports the inferred input type.
- Wire it with `useForm({ resolver: zodResolver(schema) })`, register fields with
  `form.register(...)`, submit with `form.handleSubmit(...)`, and render errors
  from `form.formState.errors`.
- On submit, pass the validated values straight to the mutation hook.

Reference: `service/todo/model/schema.ts` (schema + inferred `CreateTodoInput`)
and the form in `app/page.tsx`.

> Note: `shadcn` pulls in zod 3 alongside the app's zod 4. `pnpm-workspace.yaml`
> has a `packageExtensions` entry pinning zod 4 for `@hookform/resolvers` so its
> types resolve correctly — leave that in place.

## Conventions

- Run `pnpm lint` / `pnpm format` before finishing; Biome enforces semicolons,
  double quotes, and import sorting.
- Import shared things via the `@/` alias.
