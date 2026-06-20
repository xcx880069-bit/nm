import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: (failureCount, error) => {
        if (error instanceof Error && error.message.includes("401")) return false;
        if (error instanceof Error && error.message.includes("403")) return false;
        return failureCount < 3;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30000),
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
});

export const QUERY_KEYS = {
  series: {
    all: ["series"] as const,
    lists: () => [...QUERY_KEYS.series.all, "list"] as const,
    list: (filters?: Record<string, unknown>) =>
      [...QUERY_KEYS.series.lists(), filters] as const,
    details: () => [...QUERY_KEYS.series.all, "detail"] as const,
    detail: (id: string) => [...QUERY_KEYS.series.details(), id] as const,
    episodes: (id: string) => [...QUERY_KEYS.series.detail(id), "episodes"] as const,
    search: (q: string) => [...QUERY_KEYS.series.all, "search", q] as const,
  },
  user: {
    all: ["user"] as const,
    profile: () => [...QUERY_KEYS.user.all, "profile"] as const,
    history: () => [...QUERY_KEYS.user.all, "history"] as const,
  },
} as const;
