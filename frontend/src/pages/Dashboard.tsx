import { Link } from "react-router-dom";
import {
  Calendar,
  Goal,
  Trophy,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SectionTitle } from "@/components/SectionTitle";
import { Loader } from "@/components/Loader";
import { ErrorState } from "@/components/ErrorState";
import { MatchCard } from "@/components/MatchCard";
import { NextMatchSpotlight } from "@/components/NextMatchSpotlight";
import { PlayerChip } from "@/components/PlayerChip";
import {
  HeadlineStats,
  MatchRecords,
  PlayerLeaderboards,
} from "@/components/StatsSections";
import { useMatches } from "@/api/hooks/useMatches";
import { useDashboard } from "@/api/hooks/useTournament";
import { useTournamentStats } from "@/api/hooks/useStats";
import type { Match } from "@/api/types";
import { cn } from "@/lib/utils";

/**
 * Tournament dashboard — landing page hero, headline stats, and the next
 * match spotlight. Renders a champion card when the tournament is COMPLETED.
 */
export default function Dashboard() {
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const upcomingQuery = useMatches({ status: "UPCOMING" });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading dashboard…" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const isCompleted = data.status === "COMPLETED";
  const upcomingMatches = (upcomingQuery.data ?? []).slice(0, 4);

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      {isCompleted && data.champion ? <ChampionCard {...data.champion} /> : null}

      <section className="space-y-4">
        <SectionTitle
          kicker="Spotlight"
          title="Next Match"
          description="The next match on the schedule."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link to="/fixtures">
                <Calendar className="h-4 w-4" />
                All fixtures
              </Link>
            </Button>
          }
        />
        {data.nextMatch ? (
          (() => {
            const enriched = enrichNextMatch(data.nextMatch);
            return enriched ? (
              <NextMatchSpotlight match={enriched} />
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  No upcoming matches scheduled.
                </CardContent>
              </Card>
            );
          })()
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              No upcoming matches scheduled.
            </CardContent>
          </Card>
        )}
        {upcomingMatches.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingMatches.map((m) => (
              <MatchCard key={m.id} match={m} showTime />
            ))}
          </div>
        ) : null}
      </section>

      <DashboardStats />

      <section className="space-y-4">
        <SectionTitle
          kicker="Explore"
          title="Go deeper"
          description="Drill into groups, fixtures, and full stats."
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <NavTile to="/groups" icon={Users} label="Groups" />
          <NavTile to="/fixtures" icon={Calendar} label="Fixtures" />
          <NavTile to="/scorers" icon={Goal} label="Top Scorers" />
        </div>
      </section>
    </div>
  );
}

/**
 * Stats sections embedded under "Next Match". Fetches the tournament stats
 * aggregate independently from the dashboard payload so a slow /stats
 * response doesn't block the rest of the dashboard rendering. Renders
 * nothing while the tournament has no played matches (HeadlineStats etc.
 * would just show zeroes — better to omit until there's something to say).
 */
function DashboardStats() {
  const { data, isLoading, isError, error, refetch } = useTournamentStats();

  if (isLoading) {
    return <Loader label="Loading statistics…" />;
  }
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }
  if (data.totalMatches === 0) return null;

  return (
    <>
      <HeadlineStats stats={data} />
      <PlayerLeaderboards stats={data} />
      <MatchRecords stats={data} />
    </>
  );
}

interface ChampionProps {
  playerId: number;
  name: string;
  avatarUrl: string | null;
}

function ChampionCard({ playerId, name, avatarUrl }: ChampionProps) {
  return (
    <Card className="border-gold/50 bg-gradient-to-br from-gold/15 via-navy-900 to-navy-950">
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center sm:flex-row sm:text-left">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gold/20 text-gold">
          <Trophy className="h-10 w-10" />
        </div>
        <div className="flex-1">
          <p className="text-display text-xs uppercase tracking-[0.3em] text-gold">
            Champion
          </p>
          <Link to={`/players/${playerId}`} className="inline-block">
            <PlayerChip
              playerId={playerId}
              name={name}
              avatarUrl={avatarUrl}
              size="md"
            />
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">
            Crowned at the final whistle.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

interface NavTileProps {
  to: string;
  icon: typeof Users;
  label: string;
}

function NavTile({ to, icon: Icon, label }: NavTileProps) {
  return (
    <Link to={to}>
      <Card
        className={cn(
          "h-full transition-all hover:border-accent/60 hover:shadow-lg hover:shadow-accent/10",
        )}
      >
        <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/15 text-accent">
            <Icon className="h-5 w-5" />
          </div>
          <div className="text-sm font-medium text-black">{label}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

/**
 * The dashboard's `nextMatch` payload from the API has only player IDs. Fill
 * the display fields with placeholder names so the spotlight card can render
 * without a separate player fetch.
 */
function enrichNextMatch(m: Match | null): Match | null {
  if (!m) return null;
  return {
    ...m,
    playerAName: m.playerAName ?? `Player ${m.playerAId}`,
    playerBName: m.playerBName ?? `Player ${m.playerBId}`,
    playerAAvatarUrl: m.playerAAvatarUrl ?? null,
    playerBAvatarUrl: m.playerBAvatarUrl ?? null,
  };
}
