/**
 * TanStack Query hooks for the tournament lifecycle + dashboard.
 *
 * `useDashboard` reads the aggregated dashboard payload
 * (served at `GET /api/public/tournament/dashboard`). `useTournament`
 * reads the bare tournament entity (`GET /api/public/tournament`).
 * The mutations are the admin stage transitions from PLAN.md task 1.4
 * and each invalidate the broad set of derived caches.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { Dashboard, Stage, Tournament } from "@/api/types";

export function useDashboard() {
  return useQuery<Dashboard>({
    queryKey: queryKeys.tournament.dashboard(),
    queryFn: () => api.get("/public/tournament/dashboard"),
  });
}

export function useTournament() {
  return useQuery<Tournament>({
    queryKey: queryKeys.tournament.all(),
    queryFn: () => api.get("/public/tournament"),
  });
}

export function useTournaments() {
  return useQuery<Tournament[]>({
    queryKey: queryKeys.tournament.list(),
    queryFn: () => api.get("/public/tournaments"),
  });
}

export function useStartTournament() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/admin/tournament/start"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tournament.all() });
    },
  });
}

export function useAdvanceStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (stage: Stage) =>
      api.post("/admin/tournament/advance", { stage }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tournament.all() });
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

export function useCompleteTournament() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (championPlayerId: number) =>
      api.post("/admin/tournament/complete", { championPlayerId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tournament.all() });
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
    },
  });
}

export function useResetTournament() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (confirm: string) =>
      api.post("/admin/tournament/reset", { confirm }),
    onSuccess: () => {
      // Reset zeroes stats, deletes matches+goals, returns to DRAFT.
      qc.invalidateQueries();
    },
  });
}

export function useUpdateTournament() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name }: { name: string }) =>
      api.put("/admin/tournament", { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tournament.all() });
    },
  });
}
