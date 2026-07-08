"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { getQueryClient } from "@/lib/query-client";

export function Providers({ children }: { children: ReactNode }) {
  // NOTE: intentionally NOT `useState(() => new QueryClient())`.
  // getQueryClient() returns a fresh client per request on the server and a
  // module-level singleton in the browser — so the cache is stable across
  // renders (never recreated) while requests stay isolated on the server.
  // This is the TanStack-recommended App Router setup. See lib/query-client.ts.
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster richColors position="top-right" />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
