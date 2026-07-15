# Contributing

Thanks for contributing! This project is an opinionated base — the value is in
everyone following the *same* patterns, so please read this before opening a PR.
For the full architectural rationale, see [CLAUDE.md](./CLAUDE.md).

## Getting set up

**Prerequisites:** Node.js 20+ and [pnpm](https://pnpm.io/installation).

```bash
pnpm install
pnpm dev
```

> Use **pnpm** — not npm or yarn. A `pnpm-lock.yaml` is committed; a lockfile
> from another package manager will be rejected in review.

## Development workflow

1. Branch off `main`: `git checkout -b feat/<short-description>`.
2. Make your change, following the conventions below.
3. Run `pnpm lint` and `pnpm format` — the build must be clean.
4. Verify the app still runs (`pnpm dev`) and your feature works.
5. Commit with a clear message (see [Commits](#commits)).
6. Open a PR against `main` and describe *what* changed and *why*.

## Coding conventions

Biome enforces our style. Run it before every commit:

```bash
pnpm format   # auto-fix formatting
pnpm lint     # verify (biome check)
```

House rules Biome enforces (don't fight them):

- **Semicolons** required.
- **Double quotes** for strings.
- **Sorted imports.**

Additional conventions:

- Import shared modules via the `@/` alias — never long `../../..` chains.
- TypeScript everywhere. Prefer inferring types from Zod schemas (`z.infer`)
  over hand-writing parallel interfaces.
- Keep components in `app/` and `components/`; keep data logic out of them.

## The golden rule: respect the layers

Data access is split into two layers, and mixing them is the most common mistake
in review:

```
UI (components)  →  hooks/  →  service/  →  backend
```

- **`service/`** — plain async functions (queryFn / mutationFn). **No React, no
  hooks.** One file per operation.
- **`hooks/`** — thin `useQuery` / `useMutation` wrappers. The only thing the UI
  imports.
- **The UI imports hooks only.** ❌ Never import from `service/` in a component.

## Adding a new domain

Mirror the `todo` reference implementation (`service/todo/` + `hooks/todo/`).
Say you're adding a `post` domain:

**1. Service layer — `service/post/`**

```
service/post/
  model/
    keys.ts        # query key factory (postKeys)
    schema.ts      # Zod schema + inferred input types
    types.ts       # domain types (Post, …)
  queries/
    get-posts.ts   # async () => Promise<Post[]>
  mutations/
    create-post.ts # async (input) => Promise<Post>
  mock-db.ts       # in-memory mock (swap for real fetch later)
```

- `model/keys.ts` is a key **factory** so query and invalidation sites share the
  exact same key:

  ```ts
  export const postKeys = {
    all: ["posts"] as const,
    lists: () => [...postKeys.all, "list"] as const,
    detail: (id: string) => [...postKeys.all, "detail", id] as const,
  };
  ```

- Each operation file exports **one** async function returning a `Promise` —
  that's the `queryFn` / `mutationFn`, nothing else.

**2. Hooks layer — `hooks/post/`**

```
hooks/post/
  queries/
    use-get-posts.tsx     # wraps useQuery,   queryFn = getPosts
  mutations/
    use-create-post.tsx   # wraps useMutation, mutationFn = createPost
```

- Keep hooks thin: query key + service function + options.
- Mutations own their cache side effects — invalidate the relevant keys in
  `onSuccess` using the shared `model/keys.ts` factory.

**3. UI**

Call the hooks from your component. Never reach into `service/` directly.

## Error handling

Errors are handled **globally** — you usually don't need per-call `onError`.

- A failed query/mutation shows a sonner toast automatically.
- To customize the message, add `meta: { errorMessage: "…" }` to the
  `useQuery`/`useMutation` options.
- **The throw boundary:** backends must **RETURN** a `Result<T>` with a safe
  message (never throw across the server→client boundary); the client-side
  service function **unwraps and throws** an `AppError`. This keeps the global
  handler working while ensuring no sensitive detail leaks.
- Extend `getErrorMessage()` in `lib/errors.ts` when a new error shape appears
  (fetch `Response`, Supabase `PostgrestError`, etc.).

## Forms

Validated forms use **react-hook-form + Zod**:

- Define a Zod schema in `service/<domain>/model/schema.ts` as the single source
  of truth; infer the input type with `z.infer`.
- Wire it with `useForm({ resolver: zodResolver(schema) })`, register fields,
  submit with `form.handleSubmit(...)`, and render `form.formState.errors`.
- Pass the validated values straight to the mutation hook.

See `service/todo/model/schema.ts` and the form in `app/page.tsx`.

> Note: shadcn pulls in zod 3 alongside the app's zod 4. `pnpm-workspace.yaml`
> pins zod 4 for `@hookform/resolvers` via `packageExtensions` — **leave that in
> place.**

## Commits

- Write imperative, present-tense subjects: `feat: add post domain`,
  `fix: invalidate list after delete`.
- Keep each commit focused; separate refactors from behavior changes.

## Pull request checklist

Before requesting review, confirm:

- [ ] `pnpm lint` passes and `pnpm format` was run.
- [ ] The app builds and runs (`pnpm dev` / `pnpm build`).
- [ ] The UI imports **hooks only** — no `service/` imports in components.
- [ ] New domains follow the `service/` + `hooks/` structure above.
- [ ] New Zod schemas are the source of truth (types inferred, not duplicated).
- [ ] The PR description explains *what* and *why*.
