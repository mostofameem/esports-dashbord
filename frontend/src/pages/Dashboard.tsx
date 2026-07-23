import { useEffect } from "react";
import confetti from "canvas-confetti";
import { Link } from "react-router-dom";
import {
  Calendar,
  Goal,
  Trophy,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useBracket } from "@/api/hooks/useKnockout";
import type { Dashboard as DashboardData, Match } from "@/api/types";
import { cn } from "@/lib/utils";

/**
 * Tournament dashboard — landing page hero, headline stats, and the next
 * match spotlight. Renders a champion card when the tournament is COMPLETED.
 */
export default function Dashboard() {
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const upcomingQuery = useMatches({ status: "UPCOMING" });
  const upcomingMatches = upcomingQuery.data ?? [];

  // Only fetch the bracket when there are no upcoming matches left — that's
  // the one case where we need its champion for the spotlight/celebration.
  const hasUpcoming = upcomingMatches.length > 0;
  const bracketQuery = useBracket({
    enabled: !hasUpcoming && !upcomingQuery.isLoading,
  });
  const bracketChampion = hasUpcoming ? null : bracketQuery.data?.champion ?? null;

  // Called before any early-return so the hook order stays stable.
  useChampionCelebration(data, bracketChampion);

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
  const champion = isCompleted ? data.champion ?? bracketChampion : bracketChampion;
  const upcomingSlice = upcomingMatches.slice(1, 5);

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
        ) : champion ? (
          <ChampionSpotlight champion={champion} />
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              No upcoming matches scheduled.
            </CardContent>
          </Card>
        )}
        {upcomingSlice.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingSlice.map((m) => (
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

interface Champion {
  playerId: number;
  name: string;
  avatarUrl: string | null;
}

/**
 * Fires a one-shot confetti burst when the dashboard mounts with a champion.
 * The effect keys on the champion's identity so re-renders (refetches) during
 * the same session won't re-trigger it. Returns nothing — purely a side effect.
 */
function useChampionCelebration(
  data: DashboardData | undefined,
  bracketChampion: Champion | null,
) {
  const champion =
    data && data.status === "COMPLETED"
      ? (data.champion ?? bracketChampion)
      : bracketChampion;

  useEffect(() => {
    if (!champion) return;

    const colors = ["#fbbf24", "#f97316", "#ffffff", "#facc15"];
    const end = Date.now() + 1200;

    // Initial central cannon.
    confetti({
      particleCount: 160,
      spread: 100,
      startVelocity: 45,
      origin: { y: 0.6 },
      colors,
    });

    // Side cannons for a few seconds — the classic stadium celebration.
    const frame = window.setInterval(() => {
      if (Date.now() > end) {
        window.clearInterval(frame);
        return;
      }
      confetti({
        particleCount: 6,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.7 },
        colors,
      });
      confetti({
        particleCount: 6,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.7 },
        colors,
      });
    }, 220);

    return () => window.clearInterval(frame);
    // Re-run only when the champion identity actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [champion?.playerId, champion?.name, champion?.avatarUrl]);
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

interface ChampionSpotlightProps {
  champion: Champion;
}

/**
 * Champion presentation reused in the "Next Match" slot once the tournament is
 * COMPLETED — same warm/spotlight visual language as NextMatchSpotlight, but
 * the two-player VS becomes a single crowned winner with a gold halo.
 */
function ChampionSpotlight({ champion }: ChampionSpotlightProps) {
  const initial = (champion.name ?? "?").charAt(0).toUpperCase();
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gold/25 via-white to-gold/20 p-6 ring-1 ring-inset ring-gold/50 shadow-[0_10px_40px_-12px_rgba(251,191,36,0.5)] sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_120%_at_50%_-30%,_rgba(251,191,36,0.4),_transparent_65%)]"
      />
      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-gold/20 px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.25em] text-amber-700">
          <Trophy className="h-3.5 w-3.5" />
          Champion
        </span>
        <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Tournament winner
        </span>
      </div>

      <div className="relative mt-6 flex flex-col items-center gap-4 text-center">
        <Link to={`/players/${champion.playerId}`} className="group">
          <Avatar className="h-28 w-28 ring-4 ring-gold/60 transition-transform group-hover:scale-105 sm:h-32 sm:w-32">
            {champion.avatarUrl ? (
              <AvatarImage src={champion.avatarUrl} alt={champion.name} />
            ) : null}
            <AvatarFallback className="bg-gold/20 font-display text-3xl font-bold text-amber-700">
              {initial}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="space-y-1">
          <p className="font-display text-3xl font-black uppercase tracking-tight text-black sm:text-4xl">
            {champion.name}
          </p>
          <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-amber-700">
            <Trophy className="h-4 w-4" />
            Champion of the tournament
          </p>
        </div>
      </div>
    </div>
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
