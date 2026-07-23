/**
 * TanStack Query hooks for the knockout bracket.
 *
 * `useBracket` reads the generated bracket; `useGenerateBracket` and
 * `useResetBracket` are admin mutations that invalidate the bracket and
 * related downstream caches.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { Bracket, BracketSeed } from "@/api/types";

export function useBracket(options?: { enabled?: boolean }) {
  return useQuery<Bracket>({
    queryKey: queryKeys.knockout.bracket(),
    queryFn: () => api.get("/public/knockout/bracket"),
    enabled: options?.enabled ?? true,
  });
}

export function useGenerateBracket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (seed: BracketSeed) =>
      api.post("/admin/knockout/generate", seed),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
      qc.invalidateQueries({ queryKey: queryKeys.tournament.dashboard() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
    },
  });
}

export function useResetBracket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/admin/knockout/reset"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
      qc.invalidateQueries({ queryKey: queryKeys.tournament.dashboard() });
    },
  });
}
