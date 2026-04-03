"use client";

import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useMemo } from "react";

const maxAge = 1000 * 60 * 60 * 24; // 24 hours

const appQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: maxAge,
      staleTime: 1000 * 60, // 1 minute — data is fresh for 60s, prevents redundant refetches on navigation
    },
  },
});

function AppQueryClientProvider({ children }: { children: React.ReactNode }) {
  const persister = useMemo(() => {
    if (typeof window === "undefined") return null;

    return createAsyncStoragePersister({
      storage: window.localStorage,
    });
  }, []);

  if (!persister) {
    return <QueryClientProvider client={appQueryClient}>{children}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={appQueryClient}
      persistOptions={{ persister, maxAge: maxAge }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

export { AppQueryClientProvider };
