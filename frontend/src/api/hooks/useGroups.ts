/**
 * TanStack Query hooks for the Group domain.
 *
 * `useGroups` returns `GroupWithPlayers[]` (groups + their players).
 * `useGroupStandings` returns the ranked `StandingRow[]` for one group.
 * The mutations cover admin CRUD + reorder.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type { GroupWithPlayers, StandingRow } from "@/api/types";

export function useGroups() {
  return useQuery<GroupWithPlayers[]>({
    queryKey: queryKeys.groups.all(),
    queryFn: () => api.get("/public/groups"),
  });
}

export function useGroupStandings(groupId: number | undefined) {
  return useQuery<StandingRow[]>({
    queryKey: queryKeys.groups.standings(groupId ?? -1),
    queryFn: () => api.get(`/public/groups/${groupId}/standings`),
    enabled: groupId !== undefined,
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; tournamentId: number }) =>
      api.post("/admin/groups", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
    },
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      api.put(`/admin/groups/${id}`, { name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
    },
  });
}

export function useDeleteGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/groups/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
    },
  });
}

export function useReorderGroups() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: { id: number; orderIdx: number }[]) =>
      api.put("/admin/groups/reorder", { items }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups.all() });
    },
  });
}
