/**
 * Barrel re-exports for the API layer.
 *
 * Lets pages/components do `import { usePlayers, useDashboard } from "@/api"`.
 * Per-domain hook files remain the source of truth.
 */
export { api, TOKEN_KEY } from "@/api/client";
export { queryKeys } from "@/api/queryClient";

export * from "@/api/types";

export * from "@/api/hooks/useAuth";
export * from "@/api/hooks/useGroups";
export * from "@/api/hooks/useKnockout";
export * from "@/api/hooks/useMatches";
export * from "@/api/hooks/usePlayers";
export * from "@/api/hooks/useScorers";
export * from "@/api/hooks/useStandings";
export * from "@/api/hooks/useStats";
export * from "@/api/hooks/useTournament";
