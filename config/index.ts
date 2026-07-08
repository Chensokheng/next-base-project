/**
 * App-wide configuration. Central place for tunable values so they aren't
 * scattered across the codebase. Add new sections here as the app grows
 * (auth token lifetimes, feature flags, pagination sizes, etc.).
 */
export const config = {
  /** TanStack Query defaults — see lib/query-client.ts. */
  query: {
    /**
     * staleTime — how long fetched data is treated as "fresh". While fresh,
     * the data is served straight from cache with NO background refetch.
     * After it elapses the data becomes "stale" and the next trigger
     * (mount / refetch / invalidation) refetches it.
     *
     * We default to 1 minute: cache-first, but data still self-heals so users
     * don't stare at stale values after someone else changes them server-side.
     *
     * Set this to `Number.POSITIVE_INFINITY` to make data NEVER go stale — it
     * is then only ever updated by an explicit `invalidateQueries` (e.g. after
     * a mutation). Good for truly static data; risky as a global default
     * because unrelated changes won't show up until something invalidates.
     * You can also override staleTime per-query in the individual hook.
     */
    staleTime: 60 * 1000, // 1 minute

    /**
     * gcTime — how long an UNUSED query's cache is kept in memory after its
     * last observer unmounts, before it's garbage-collected. Separate from
     * staleTime (freshness). Default 5 minutes.
     */
    gcTime: 5 * 60 * 1000, // 5 minutes

    /** Number of retries on a failed query before surfacing the error. */
    retry: 1,

    /** Don't refetch just because the window regained focus. */
    refetchOnWindowFocus: false,
  },

  /**
   * Auth-related config. Placeholder for values we'll add later, e.g.
   * access-token max age, refresh thresholds, etc.
   */
  auth: {
    // accessTokenMaxAge: 15 * 60 * 1000, // example: 15 minutes
  },
} as const;
