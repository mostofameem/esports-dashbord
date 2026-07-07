/**
 * TanStack Query hooks for the Player domain.
 *
 * Public reads (`usePlayers`, `usePlayer`, `usePlayerStats`) hit
 * `/api/public/players...`; mutations hit `/api/admin/players...` and
 * require a JWT (attached by the axios interceptor in `client.ts`).
 *
 * Each mutation invalidates the read keys it could affect so the UI
 * stays in sync without manual refetch calls.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type {
  Player,
  PlayerCreateInput,
  PlayerStats,
  PlayerUpdateInput,
} from "@/api/types";

export function usePlayers() {
  return useQuery<Player[]>({
    queryKey: queryKeys.players.all(),
    queryFn: () => api.get("/public/players"),
  });
}

export function usePlayer(id: number | undefined) {
  return useQuery<Player>({
    queryKey: queryKeys.players.detail(id ?? -1),
    queryFn: () => api.get(`/public/players/${id}`),
    enabled: id !== undefined,
  });
}

export function usePlayerStats(id: number | undefined) {
  return useQuery<PlayerStats>({
    queryKey: queryKeys.players.stats(id ?? -1),
    queryFn: () => api.get(`/public/players/${id}/stats`),
    enabled: id !== undefined,
  });
}

export function useCreatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlayerCreateInput) => api.post("/admin/players", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
    },
  });
}

export function useUpdatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: PlayerUpdateInput }) =>
      api.put(`/admin/players/${id}`, input),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
      qc.invalidateQueries({ queryKey: queryKeys.players.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.players.stats(id) });
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
    },
  });
}

export function useDeletePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/players/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
    },
  });
}

export function useAssignGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, groupId }: { id: number; groupId: number | null }) =>
      api.patch(`/admin/players/${id}/group`, { groupId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
    },
  });
}
