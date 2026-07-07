/**
 * TanStack Query hooks for the top-scorers leaderboard.
 */
import { useQuery } from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { ScorerBreakdown, TopScorerRow } from "@/api/types";

export function useTopScorers(limit?: number) {
  return useQuery<TopScorerRow[]>({
    queryKey: queryKeys.scorers.top(limit),
    queryFn: () => api.get("/public/scorers", { params: { limit } }),
  });
}

export function useScorerBreakdown(playerId: number | undefined) {
  return useQuery<ScorerBreakdown>({
    queryKey: queryKeys.scorers.breakdown(playerId ?? -1),
    queryFn: () => api.get(`/public/scorers/${playerId}/breakdown`),
    enabled: playerId !== undefined,
  });
}
