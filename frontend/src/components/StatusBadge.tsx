import { Badge, type BadgeProps } from "@/components/ui/badge";
import type {
  MatchStatus,
  PlayerStatus,
} from "@/api/types";

/**
 * Single badge for the status vocabularies used across the app:
 *
 * <ul>
 *   <li>Player progression: {@code SAFE} / {@code IN_RACE} / {@code ELIMINATED} / {@code NONE}</li>
 *   <li>Match lifecycle: {@code UPCOMING} / {@code LIVE} / {@code COMPLETED} / {@code CANCELLED}</li>
 * </ul>
 *
 * The {@code variant} mapping lives in one place so chartreuse-vs-red
 * consistency is enforced.
 */
export type StatusBadgeVariant =
  | PlayerStatus
  | MatchStatus;

const VARIANT_MAP: Record<StatusBadgeVariant, BadgeProps["variant"]> = {
  NONE: "secondary",
  SAFE: "safe",
  IN_RACE: "race",
  ELIMINATED: "eliminated",

  UPCOMING: "outline",
  LIVE: "live",
  COMPLETED: "gold",
  CANCELLED: "destructive",
};

const LABEL_MAP: Record<StatusBadgeVariant, string> = {
  NONE: "—",
  SAFE: "SAFE",
  IN_RACE: "IN RACE",
  ELIMINATED: "OUT",

  UPCOMING: "UPCOMING",
  LIVE: "LIVE",
  COMPLETED: "FINAL",
  CANCELLED: "CANCELLED",
};

interface StatusBadgeProps {
  status: StatusBadgeVariant;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge variant={VARIANT_MAP[status] ?? "secondary"} className={className}>
      {LABEL_MAP[status]}
    </Badge>
  );
}
