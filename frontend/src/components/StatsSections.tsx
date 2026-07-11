import { Link } from "react-router-dom";
import {
  Activity,
  Award,
  Flame,
  Goal,
  Layers,
  PlusCircle,
  Shield,
  Swords,
  Trophy,
  Users,
} from "lucide-react";

import { SectionTitle } from "@/components/SectionTitle";
import { StatCard } from "@/components/StatCard";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import type { TournamentStats } from "@/api/types";

/**
 * Tournament-stats sections embedded under "Next Match" on the Dashboard.
 *
 * Each section is a `<section className="space-y-4">` with its own
 * SectionTitle, designed to drop into a parent that provides vertical
 * rhythm (e.g. `space-y-8`).
 */

export function HeadlineStats({ stats }: { stats: TournamentStats }) {
  return (
    <section className="space-y-4">
      <SectionTitle kicker="At a glance" title="Headline numbers" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard icon={Users} value={stats.totalPlayers} label="Players" />
        <StatCard icon={Layers} value={stats.totalGroups} label="Groups" />
        <StatCard
          icon={Activity}
          value={stats.matchesPlayed}
          label="Played"
          hint={`of ${stats.totalMatches} scheduled`}
        />
        <StatCard icon={Goal} value={stats.totalGoals} label="Goals" />
        <StatCard
          icon={PlusCircle}
          value={stats.avgGoalsPerMatch.toFixed(2)}
          label="Avg/Match"
        />
        <StatCard
          icon={Swords}
          value={
            stats.totalMatches > 0
              ? Math.round(
                  (stats.matchesPlayed / stats.totalMatches) * 100,
                )
              : 0
          }
          label="% Complete"
        />
        <StatCard
          icon={Shield}
          value={stats.cards.totalYellow}
          label="Yellow Cards"
        />
        <StatCard
          icon={Shield}
          value={stats.cards.totalRed}
          label="Red Cards"
        />
      </div>
    </section>
  );
}

export function PlayerLeaderboards({ stats }: { stats: TournamentStats }) {
  const cards: LeaderCardSpec[] = [
    {
      icon: Goal,
      title: "Top Scorer",
      stat: stats.topScorer,
      valueLabel: "goals",
    },
    {
      icon: Trophy,
      title: "Most Wins",
      stat: stats.mostWins,
      valueLabel: "wins",
    },
    {
      icon: Shield,
      title: "Best Goal Difference",
      stat: stats.bestGd,
      valueLabel: "GD",
      signedValue: true,
    },
    {
      icon: Flame,
      title: "Longest Win Streak",
      stat: stats.longestWinStreak,
      valueLabel: "in a row",
    },
    {
      icon: Shield,
      title: "Most Clean Sheets",
      stat: stats.cleanSheets,
      valueLabel: "sheets",
    },
    {
      icon: Shield,
      title: "Best Fair Play",
      stat: stats.fairPlayLeader,
      valueLabel: "FP pts",
    },
  ];
  return (
    <section className="space-y-4">
      <SectionTitle kicker="Players" title="Category leaders" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((spec) => (
          <LeaderCard key={spec.title} spec={spec} />
        ))}
      </div>
    </section>
  );
}

interface LeaderCardSpec {
  icon: typeof Goal;
  title: string;
  stat: TournamentStats["topScorer"];
  valueLabel: string;
  signedValue?: boolean;
}

function LeaderCard({ spec }: { spec: LeaderCardSpec }) {
  const Icon = spec.icon;
  const stat = spec.stat;
  return (
    <Card className="h-full">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-display text-xs uppercase tracking-wider text-muted-foreground">
            {spec.title}
          </p>
          {stat ? (
            <Link
              to={`/players/${stat.playerId}`}
              className="block truncate font-medium text-black hover:text-accent"
              title={stat.name}
            >
              {stat.name}
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">—</p>
          )}
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold text-gold tabular-nums">
            {stat
              ? spec.signedValue && stat.value > 0
                ? `+${stat.value}`
                : stat.value
              : "—"}
          </p>
          <p className="text-xs text-muted-foreground">{spec.valueLabel}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function MatchRecords({ stats }: { stats: TournamentStats }) {
  return (
    <section className="space-y-4">
      <SectionTitle
        kicker="Records"
        title="Match milestones"
        description="The standout results from the tournament so far."
      />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <BiggestWinCard stats={stats} />
        <MostGoalsCard stats={stats} />
      </div>
    </section>
  );
}

function BiggestWinCard({ stats }: { stats: TournamentStats }) {
  const win = stats.biggestWin;
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <h3 className="inline-flex items-center gap-2 text-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <Award className="h-4 w-4 text-gold" />
          Biggest Win
        </h3>
      </CardHeader>
      <CardContent>
        {win ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-medium text-black">
                {win.winnerName}
              </span>
              <span className="font-display text-2xl font-bold text-gold tabular-nums">
                {win.winnerScore}
                <span className="px-1 text-muted-foreground">:</span>
                {win.loserScore}
              </span>
              <span className="truncate font-medium text-muted-foreground">
                {win.loserName}
              </span>
            </div>
            <Link
              to={`/matches/${win.matchId}`}
              className="block text-right text-xs text-accent hover:underline"
            >
              View match →
            </Link>
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No matches played yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function MostGoalsCard({ stats }: { stats: TournamentStats }) {
  const m = stats.mostGoalsInMatch;
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <h3 className="inline-flex items-center gap-2 text-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          <Goal className="h-4 w-4 text-accent" />
          Most Goals in a Match
        </h3>
      </CardHeader>
      <CardContent>
        {m ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-medium text-black">
                {m.playerAName}
              </span>
              <span className="font-display text-2xl font-bold text-gold tabular-nums">
                {m.totalGoals}
              </span>
              <span className="truncate font-medium text-muted-foreground">
                {m.playerBName}
              </span>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              Combined goals in the match
            </p>
            <Link
              to={`/matches/${m.matchId}`}
              className="block text-right text-xs text-accent hover:underline"
            >
              View match →
            </Link>
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No matches played yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
