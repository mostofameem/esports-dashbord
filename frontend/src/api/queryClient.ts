/**
 * Centralised TanStack Query key factory.
 *
 * Keeps cache keys consistent across hooks so mutations can invalidate
 * the right slices of server state. Each factory returns a readonly
 * tuple, satisfying TanStack's `QueryKey` (readonly `unknown[]`) shape.
 */
export const queryKeys = {
  players: {
    all: () => ["players"] as const,
    detail: (id: number) => ["players", id] as const,
    stats: (id: number) => ["players", id, "stats"] as const,
  },
  groups: {
    all: () => ["groups"] as const,
    standings: (groupId: number) => ["groups", groupId, "standings"] as const,
  },
  matches: {
    all: () => ["matches"] as const,
    // `filters` is intentionally loosely typed — callers pass `MatchFilters`,
    // which has no index signature and so isn't assignable to `Record<string, unknown>`.
    list: (filters?: unknown) =>
      ["matches", "list", filters ?? {}] as const,
    adminList: (filters?: unknown) =>
      ["matches", "adminList", filters ?? {}] as const,
    detail: (id: number) => ["matches", id] as const,
    next: () => ["matches", "next"] as const,
  },
  standings: {
    all: () => ["standings"] as const,
    group: (groupId: number | undefined) =>
      ["standings", groupId ?? "all"] as const,
  },
  knockout: {
    bracket: () => ["knockout", "bracket"] as const,
  },
  scorers: {
    top: (limit?: number) => ["scorers", "top", limit ?? "default"] as const,
    breakdown: (playerId: number) =>
      ["scorers", playerId, "breakdown"] as const,
  },
  stats: {
    tournament: () => ["stats", "tournament"] as const,
  },
  tournament: {
    all: () => ["tournament"] as const,
    list: () => ["tournament", "list"] as const,
    dashboard: () => ["tournament", "dashboard"] as const,
  },
} as const;
