import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Goal as GoalIcon,
  Layers,
  Percent,
  Trophy,
} from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { StandingsTable } from "@/components/StandingsTable";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  useGroupStandings,
  useGroups,
} from "@/api/hooks/useGroups";
import { usePlayer, usePlayerStats } from "@/api/hooks/usePlayers";
import type { MatchSummary } from "@/api/types";
import { cn } from "@/lib/utils";

export default function PlayerProfile() {
  const { id } = useParams<{ id: string }>();
  const playerId = id ? Number(id) : undefined;
  const playerQuery = usePlayer(playerId);
  const statsQuery = usePlayerStats(playerId);

  if (playerId === undefined || Number.isNaN(playerId)) {
    return (
      <div className="container mx-auto px-4 py-8">
        <EmptyState title="Player not found" description="No player ID was provided." />
      </div>
    );
  }
  if (playerQuery.isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading player…" />
      </div>
    );
  }
  if (playerQuery.isError || !playerQuery.data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={
            playerQuery.error instanceof Error
              ? playerQuery.error.message
              : undefined
          }
          onRetry={() => void playerQuery.refetch()}
        />
      </div>
    );
  }

  const player = playerQuery.data;
  const stats = statsQuery.data;

  return (
    <div className="container mx-auto space-y-6 px-4 py-8">
      <BackLink />
      <HeroCard player={player} />
      <StatGrid player={player} />
      {player.groupId ? (
        <GroupStandingsSection groupId={player.groupId} />
      ) : null}
      <RecentMatchesSection
        loading={statsQuery.isLoading}
        matches={stats?.recentMatches ?? []}
        error={statsQuery.error}
        onRetry={() => void statsQuery.refetch()}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/players"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-black"
    >
      <ArrowLeft className="h-4 w-4" />
      All players
    </Link>
  );
}

interface HeroCardProps {
  player: ReturnType<typeof usePlayer>["data"];
}

function HeroCard({ player }: HeroCardProps) {
  if (!player) return null;
  const winRate = player.played > 0
    ? Math.round((player.wins / player.played) * 100)
    : 0;
  return (
    <Card className="border-accent/30 bg-gradient-to-br from-accent/10 via-navy-900/60 to-navy-950">
      <CardContent className="flex flex-col items-center gap-5 p-6 sm:flex-row sm:items-start">
        <PlayerChip
          playerId={player.id}
          name={player.name}
          avatarUrl={player.avatarUrl}
          size="md"
          plain
        />
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center">
            <h1 className="text-display text-3xl font-bold text-black">
              {player.name}
            </h1>
            <StatusBadge status={player.status} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground sm:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4" />
              Group {player.groupId ?? "Unassigned"}
            </span>
            {player.rank ? (
              <span className="inline-flex items-center gap-1.5 text-gold">
                <Trophy className="h-4 w-4" />
                Rank {player.rank}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Percent className="h-4 w-4" />
              {winRate}% win rate
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatGrid({ player }: { player: NonNullable<ReturnType<typeof usePlayer>["data"]> }) {
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <StatTile label="Played" value={player.played} />
      <StatTile label="Wins" value={player.wins} accent="text-status-safe" />
      <StatTile label="Draws" value={player.draws} />
      <StatTile label="Losses" value={player.losses} accent="text-status-eliminated" />
      <StatTile
        label="Goals For"
        value={player.gf}
        icon={GoalIcon}
      />
      <StatTile
        label="Goal Diff"
        value={player.gd > 0 ? `+${player.gd}` : player.gd}
        accent={
          player.gd > 0
            ? "text-status-safe"
            : player.gd < 0
              ? "text-status-eliminated"
              : undefined
        }
      />
    </section>
  );
}

interface StatTileProps {
  label: string;
  value: number | string;
  accent?: string;
  icon?: typeof GoalIcon;
}

function StatTile({ label, value, accent, icon: Icon }: StatTileProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-1 p-4 text-center">
        {Icon ? <Icon className="h-4 w-4 text-muted-foreground" /> : null}
        <p className={cn("font-display text-2xl font-bold tabular-nums", accent ?? "text-black")}>
          {value}
        </p>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
      </CardContent>
    </Card>
  );
}

function GroupStandingsSection({ groupId }: { groupId: number }) {
  const { data: groups } = useGroups();
  const group = groups?.find((g) => g.id === groupId);
  const standingsQuery = useGroupStandings(groupId);

  return (
    <section className="space-y-3">
      <SectionTitle
        kicker="Group"
        title={group ? group.name : `Group ${groupId}`}
        description="Where this player stands in their group."
      />
      {standingsQuery.isLoading ? (
        <Loader label="Loading standings…" />
      ) : standingsQuery.data && standingsQuery.data.length > 0 ? (
        <StandingsTable rows={standingsQuery.data} />
      ) : (
        <p className="text-sm text-muted-foreground">
          No standings available yet.
        </p>
      )}
    </section>
  );
}

interface RecentMatchesSectionProps {
  loading: boolean;
  matches: MatchSummary[];
  error: unknown;
  onRetry: () => void;
}

function RecentMatchesSection({
  loading,
  matches,
  error,
  onRetry,
}: RecentMatchesSectionProps) {
  return (
    <section className="space-y-3">
      <SectionTitle
        kicker="Form"
        title="Recent matches"
        description="The player's last five completed matches."
      />
      {loading ? (
        <Loader label="Loading matches…" />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={onRetry}
        />
      ) : matches.length === 0 ? (
        <EmptyState
          title="No matches yet"
          description="This player hasn't completed any matches."
        />
      ) : (
        <div className="space-y-2">
          {matches.map((m) => (
            <RecentMatchRow key={m.matchId} match={m} />
          ))}
        </div>
      )}
    </section>
  );
}

function RecentMatchRow({ match }: { match: MatchSummary }) {
  const result = match.result?.toUpperCase();
  const resultColor =
    result === "W"
      ? "text-status-safe bg-status-safe/10"
      : result === "L"
        ? "text-status-eliminated bg-status-eliminated/10"
        : "text-muted-foreground bg-navy-800/60";

  return (
    <Link
      to={`/matches/${match.matchId}`}
      className="block"
    >
      <Card className="transition-all hover:border-accent/50">
        <CardContent className="flex items-center gap-3 p-3">
          <span
            className={cn(
              "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md font-display text-sm font-bold",
              resultColor,
            )}
          >
            {result ?? "—"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-black">
              vs {match.opponentName ?? "TBD"}
            </p>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {match.stage}
            </p>
          </div>
          <span className="font-display text-lg font-bold text-gold tabular-nums">
            {match.scoreFor ?? "–"}
            <span className="px-1 text-muted-foreground">:</span>
            {match.scoreAgainst ?? "–"}
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}
