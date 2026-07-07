/**
 * TanStack Query hook for the tournament-wide statistics aggregate.
 */
import { useQuery } from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { TournamentStats } from "@/api/types";

export function useTournamentStats() {
  return useQuery<TournamentStats>({
    queryKey: queryKeys.stats.tournament(),
    queryFn: () => api.get("/public/stats"),
  });
}
