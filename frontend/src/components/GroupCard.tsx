import type { ReactNode } from "react";
import { Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { GroupData, StandingRow } from "@/api/types";
import { cn } from "@/lib/utils";

interface GroupCardProps {
  group: GroupData;
  /** Standings rows (already sorted by rank); omitted for an empty group. */
  standings?: StandingRow[];
  /** Override the default children slot — useful when embedding a custom table. */
  children?: ReactNode;
  /** Number of qualification spots to highlight at the top of the table. Default 2. */
  qualifyingSpots?: number;
  className?: string;
}

/**
 * Per-group card used on the Groups & Standings page.
 *
 * <p>Renders the group name as a header and either an inline mini-standings
 * table (top finishers highlighted) or arbitrary children. Clicking the
 * header navigates to the group's standings view (handled by the page).
 */
export function GroupCard({
  group,
  standings,
  children,
  qualifyingSpots = 2,
  className,
}: GroupCardProps) {
  return (
    <Card className={cn("flex h-full flex-col", className)}>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <Link
          to={`/groups`}
          className="text-display text-xl font-bold text-accent hover:underline"
        >
          {group.name}
        </Link>
        <Trophy className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="flex-1 pb-4">
        {children ??
          (standings && standings.length > 0 ? (
            <MiniStandings
              standings={standings}
              qualifyingSpots={qualifyingSpots}
            />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No players yet.
            </p>
          ))}
      </CardContent>
    </Card>
  );
}

interface MiniStandingsProps {
  standings: StandingRow[];
  qualifyingSpots: number;
}

function MiniStandings({ standings, qualifyingSpots }: MiniStandingsProps) {
  return (
    <ol className="divide-y divide-navy-800">
      {standings.map((row, idx) => {
        const qualifies = idx < qualifyingSpots;
        return (
          <li
            key={row.player.id}
            className={cn(
              "flex items-center gap-2 py-2 text-sm",
              qualifies && "bg-gold/5",
            )}
          >
            <span
              className={cn(
                "w-6 text-center font-display text-sm font-bold",
                qualifies ? "text-gold" : "text-muted-foreground",
              )}
            >
              {idx + 1}
            </span>
            <Link
              to={`/players/${row.player.id}`}
              className="flex-1 truncate font-medium text-black hover:text-accent"
              title={row.player.name}
            >
              {row.player.name}
            </Link>
            <span className="font-display font-semibold text-black">
              {row.points}
            </span>
            <span className="w-8 text-right text-xs text-muted-foreground">
              {row.played}P
            </span>
          </li>
        );
      })}
    </ol>
  );
}
