/**
 * TanStack Query hooks for standings.
 *
 * `useStandings(groupId?)` — one group (or all groups when omitted).
 * `useAllStandings` — standings across every group, keyed by group id.
 */
import { useQuery } from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { StandingRow } from "@/api/types";

export function useStandings(groupId?: number) {
  return useQuery<StandingRow[]>({
    queryKey: queryKeys.standings.group(groupId),
    queryFn: () => api.get("/public/standings", { params: { groupId } }),
  });
}

export function useAllStandings() {
  return useQuery<Record<number, StandingRow[]>>({
    queryKey: queryKeys.standings.all(),
    queryFn: () => api.get("/public/standings"),
  });
}
