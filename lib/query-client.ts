import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { config } from "@/config";
import { getErrorMessage } from "@/lib/errors";

/**
 * Opt into typed `meta` so any query/mutation can set a custom error message:
 *   useMutation({ mutationFn, meta: { errorMessage: "Couldn't create todo" } })
 * The global handlers below read `meta.errorMessage` first, then fall back to
 * the normalized error.
 */
declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: { errorMessage?: string };
    mutationMeta: { errorMessage?: string };
  }
}

/**
 * Factory so the server and each browser session get their own QueryClient.
 * Never share a single client across requests on the server.
 *
 * Defaults come from `config.query` — tune caching behaviour there, not here.
 * Query/mutation errors are funneled through one place so nothing fails
 * silently; individual calls can still add their own `onError` on top.
 */
export function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        toast.error(query.meta?.errorMessage ?? getErrorMessage(error));
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        toast.error(mutation.meta?.errorMessage ?? getErrorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: config.query.staleTime,
        gcTime: config.query.gcTime,
        retry: config.query.retry,
        refetchOnWindowFocus: config.query.refetchOnWindowFocus,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * On the server always make a fresh client. In the browser reuse a singleton
 * so React state (e.g. Suspense) doesn't discard the cache on re-render.
 */
export function getQueryClient() {
  if (typeof window === "undefined") {
    return makeQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}
