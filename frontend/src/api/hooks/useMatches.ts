/**
 * TanStack Query hooks for the Match domain.
 *
 * Reads: list (with optional filters), detail, "next" match.
 * Mutations: create/update/delete (admin), submit/clear result (admin).
 * Result mutations invalidate standings, scorers, bracket, and dashboard
 * because they flow through the transactional `ResultService` and
 * recompute all derived state.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api } from "@/api/client";
import { queryKeys } from "@/api/queryClient";
import type {
  AdminMatchQuery,
  Match,
  MatchCreateInput,
  MatchDetail,
  MatchFilters,
  MatchUpdateInput,
  Page,
  ResultInput,
} from "@/api/types";

export function useMatches(filters?: MatchFilters) {
  return useQuery<Match[]>({
    queryKey: queryKeys.matches.list(filters),
    queryFn: () =>
      api.get<Match[]>("/public/matches", {
        params: filters as unknown as Record<string, unknown>,
      }),
  });
}

/**
 * Paginated, server-side filtered admin listing. Pass a large {@code size}
 * (e.g. 200) when you effectively need the whole list — e.g. /admin/fixtures
 * uses it for reorder-by-number which needs every match loaded.
 */
export function useAdminMatches(query?: AdminMatchQuery) {
  return useQuery<Page<Match>>({
    queryKey: queryKeys.matches.adminList(query),
    queryFn: () =>
      api.get<Page<Match>>("/admin/matches", {
        params: query as unknown as Record<string, unknown>,
      }),
  });
}

export function useMatch(id: number | undefined) {
  return useQuery<MatchDetail>({
    queryKey: queryKeys.matches.detail(id ?? -1),
    queryFn: () => api.get(`/public/matches/${id}`),
    enabled: id !== undefined,
  });
}

export function useNextMatch() {
  return useQuery<Match | null>({
    queryKey: queryKeys.matches.next(),
    queryFn: () => api.get("/public/matches/next"),
  });
}

export function useCreateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: MatchCreateInput) => api.post("/admin/matches", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

export function useUpdateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: MatchUpdateInput }) =>
      api.put(`/admin/matches/${id}`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

export function useDeleteMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/matches/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

export function useDeleteMatches() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) =>
      api.delete("/admin/matches/batch", { data: { ids } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

/**
 * Reorder matches by `displayOrder`. Optimistic: writes the new order to the
 * adminList cache immediately so the row snaps to its new position before the
 * server responds, then rolls back on error and refetches on settle so the
 * authoritative server order wins.
 *
 * Cache shape note: the admin cache is a {@link Page}&lt;Match&gt; (the listing
 * endpoint is paginated), so we update {@code content} in place.
 */
export function useReorderMatches(filters?: AdminMatchQuery) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: { id: number; displayOrder: number }[]) =>
      api.put<Page<Match>>("/admin/matches/reorder", { items }),
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: queryKeys.matches.adminList() });
      const key = queryKeys.matches.adminList(filters);
      const previous = qc.getQueryData<Page<Match>>(key);
      if (previous) {
        const byId = new Map(items.map((it) => [it.id, it.displayOrder]));
        const nextContent = previous.content
          .map((m) =>
            byId.has(m.id) ? { ...m, displayOrder: byId.get(m.id)! } : m,
          )
          .sort((a, b) => a.displayOrder - b.displayOrder);
        qc.setQueryData<Page<Match>>(key, { ...previous, content: nextContent });
      }
      return { previous };
    },
    onError: (_err, _items, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(queryKeys.matches.adminList(filters), ctx.previous);
      }
    },
    onSettled: () => {
      // Invalidate the whole "matches" namespace so the public list cache
      // (used by /fixtures, dashboard next-match, etc.) refetches with the
      // new displayOrder too — not just the admin cache.
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
    },
  });
}

export function useSubmitResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: ResultInput }) =>
      api.post(`/admin/matches/${id}/result`, input),
    onSuccess: () => {
      // ResultService recomputes standings, scorers, bracket, dashboard.
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
      qc.invalidateQueries({ queryKey: queryKeys.scorers.top() });
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.tournament.dashboard() });
      qc.invalidateQueries({ queryKey: queryKeys.stats.tournament() });
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
    },
  });
}

export function useEditResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: ResultInput }) =>
      api.put(`/admin/matches/${id}/result`, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
      qc.invalidateQueries({ queryKey: queryKeys.scorers.top() });
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.tournament.dashboard() });
      qc.invalidateQueries({ queryKey: queryKeys.stats.tournament() });
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
    },
  });
}

export function useClearResult() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/matches/${id}/result`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.matches.all() });
      qc.invalidateQueries({ queryKey: queryKeys.standings.all() });
      qc.invalidateQueries({ queryKey: queryKeys.scorers.top() });
      qc.invalidateQueries({ queryKey: queryKeys.knockout.bracket() });
      qc.invalidateQueries({ queryKey: queryKeys.tournament.dashboard() });
      qc.invalidateQueries({ queryKey: queryKeys.stats.tournament() });
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
    },
  });
}
