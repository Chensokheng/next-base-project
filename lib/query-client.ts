import { QueryClient } from "@tanstack/react-query";

/**
 * Factory so the server and each browser session get their own QueryClient.
 * Never share a single client across requests on the server.
 */
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is considered fresh for 1 minute; tune per-query as needed.
        staleTime: 60 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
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
