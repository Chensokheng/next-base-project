# CLAUDE.md

Guidance for working in this repository.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19
- TypeScript, Tailwind CSS v4, Base UI / shadcn components
- Biome for lint + format (`pnpm lint`, `pnpm format`)
- **Package manager: pnpm** (not npm/yarn)
- Data fetching: **TanStack Query v5** (`@tanstack/react-query`). Query defaults
  live in `config/index.ts` (`config.query`), not hardcoded in the client.
  Default `staleTime` is 1 min (cache-first but self-healing); set it to
  `Infinity` for never-refetch, or override per-query in the hook.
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

## Error handling

Query and mutation errors are handled **globally**, not per-hook, so nothing
fails silently.

- `makeQueryClient()` wires `QueryCache`/`MutationCache` `onError`, which shows a
  **sonner** toast for any failed query or mutation.
- The message is `meta.errorMessage` if the call sets one, else the normalized
  message from `lib/errors.ts` (`getErrorMessage`).
- To customize a message, add `meta: { errorMessage: "…" }` to the
  `useQuery`/`useMutation` options (typed via module augmentation in
  `lib/query-client.ts`). See `hooks/todo/mutations/use-create-todo.tsx`.
- Extend `getErrorMessage` as new error shapes appear (fetch `Response`,
  Supabase `PostgrestError`, etc.).
- `<Toaster/>` is mounted once in `components/providers.tsx`.
- A call can still add its own `onError` on top of the global one for bespoke
  handling (e.g. field-level form errors).

### The throw boundary (important)

TanStack's global `onError` only fires when the `queryFn`/`mutationFn` **throws**.
But we must NOT throw across the server→client boundary (Next redacts messages;
risk of leaking sensitive detail), and Supabase doesn't throw at all — it returns
`{ data, error }`. So the rule:

> **Backends RETURN, the service function THROWS.** Server Actions (and any
> backend that returns) hand back a `Result<T>` with a *safe* message. The
> client-side service function (`service/<domain>/…`) unwraps it and throws an
> `AppError`. The throw always happens client-side with an already-safe message,
> so the global funnel works and nothing leaks.

```ts
// Supabase: unwrap { data, error } → throw
const { data, error } = await supabase.from("todos").select();
if (error) throw new AppError(error.message);
return data;

// Server Action: action returns Result<T> (safe message, never throws across
// the wire); the service fn re-throws on the client.
const res = await createTodoAction(input);
if (res.error) throw new AppError(res.error);
return res.data;
```

`AppError` and `Result<T>` live in `lib/errors.ts`.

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
