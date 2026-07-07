import { Link } from "react-router-dom";
import { Goal, Medal } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { Stagger, StaggerItem } from "@/components/motion";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTopScorers } from "@/api/hooks/useScorers";
import type { TopScorerRow } from "@/api/types";
import { cn } from "@/lib/utils";

const TOP_SCORER_LIMIT = 20;

export default function TopScorers() {
  const { data, isLoading, isError, error, refetch } = useTopScorers(TOP_SCORER_LIMIT);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading top scorers…" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const rows = data ?? [];

  return (
    <div className="container mx-auto space-y-6 px-4 py-8">
      <SectionTitle
        kicker="Leaderboard"
        title="Top Scorers"
        description="The golden boot race, ranked by goals scored."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={Goal}
          title="No goals yet"
          description="Once matches start producing goals, the leaderboard will appear here."
        />
      ) : (
        <>
          <Podium rows={rows.slice(0, 3)} />
          <FullTable rows={rows} />
        </>
      )}
    </div>
  );
}

function Podium({ rows }: { rows: TopScorerRow[] }) {
  if (rows.length === 0) return null;
  return (
    <Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {rows.map((row, idx) => (
        <StaggerItem key={row.playerId}>
          <PodiumCard row={row} rank={idx + 1} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

interface PodiumCardProps {
  row: TopScorerRow;
  rank: number;
}

function PodiumCard({ row, rank }: PodiumCardProps) {
  const isFirst = rank === 1;
  return (
    <Card
      className={cn(
        isFirst && "border-gold/50 bg-gradient-to-br from-gold/15 to-navy-900/60",
      )}
    >
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={cn(
            "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full font-display text-lg font-bold",
            isFirst
              ? "bg-gold/20 text-gold"
              : rank === 2
                ? "bg-slate-400/20 text-slate-700"
                : "bg-orange-700/20 text-orange-600",
          )}
        >
          {rank}
        </div>
        <div className="min-w-0 flex-1">
          <Link to={`/players/${row.playerId}`}>
            <PlayerChip
              playerId={row.playerId}
              name={row.name}
              avatarUrl={row.avatarUrl}
              size="sm"
            />
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            {row.matches} match{row.matches === 1 ? "" : "es"} ·{" "}
            {row.average} avg
          </p>
        </div>
        <div className="text-right">
          <p
            className={cn(
              "font-display text-2xl font-bold tabular-nums",
              isFirst ? "text-gold" : "text-black",
            )}
          >
            {row.goals}
          </p>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            goals
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function FullTable({ rows }: { rows: TopScorerRow[] }) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-navy-700 hover:bg-transparent">
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>Player</TableHead>
                <TableHead className="text-center">Goals</TableHead>
                <TableHead className="text-center">Matches</TableHead>
                <TableHead className="text-center">Average</TableHead>
                <TableHead className="text-center">
                  <span className="inline-flex items-center gap-1">
                    <Medal className="h-3 w-3" />
                    Hat-tricks
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, idx) => (
                <TableRow
                  key={row.playerId}
                  className={cn(
                    "border-navy-800",
                    idx === 0 && "bg-gold/5",
                  )}
                >
                  <TableCell
                    className={cn(
                      "text-center font-display font-bold",
                      idx === 0 ? "text-gold" : "text-muted-foreground",
                    )}
                  >
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <Link
                      to={`/players/${row.playerId}`}
                      className="font-medium text-black hover:text-accent"
                    >
                      {row.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-center font-display font-bold text-gold tabular-nums">
                    {row.goals}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {row.matches}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {row.average.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {row.hatTricks}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
