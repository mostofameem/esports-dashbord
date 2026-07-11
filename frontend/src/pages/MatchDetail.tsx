import { Link, useParams } from "react-router-dom";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import {
  ArrowLeft,
  Award,
  Calendar,
  Clock,
  Flag,
  Hand,
  StickyNote,
} from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { useMatch } from "@/api/hooks/useMatches";
import type { GoalSummary, MatchDetail as MatchDetailType } from "@/api/types";
import { cn, toBdWallClock } from "@/lib/utils";

const STAGE_LABEL: Record<string, string> = {
  GROUP: "Group Stage",
  QUARTERFINAL: "Quarterfinal",
  SEMIFINAL: "Semifinal",
  THIRD_PLACE: "Third Place",
  FINAL: "Final",
};

export default function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const matchId = id ? Number(id) : undefined;
  const { data, isLoading, isError, error, refetch } = useMatch(matchId);

  if (matchId === undefined || Number.isNaN(matchId)) {
    return (
      <div className="container mx-auto px-4 py-8">
        <EmptyState title="Match not found" description="No match ID was provided." />
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading match…" />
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

  return <MatchDetailView match={data} />;
}

function MatchDetailView({ match }: { match: MatchDetailType }) {
  const scheduled = match.scheduledAt ? toBdWallClock(parseISO(match.scheduledAt)) : null;
  const hasScore = match.scoreA !== null && match.scoreB !== null;
  const completed = match.status === "COMPLETED";

  return (
    <div className="container mx-auto space-y-6 px-4 py-8">
      <BackLink />
      <Scoreboard match={match} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <InfoCard match={match} scheduled={scheduled} />
        <ScorersCard match={match} />
        <CardsCard match={match} />
      </div>

      {match.notes ? <NotesCard notes={match.notes} /> : null}

      {match.motm ? <MotmCard motm={match.motm} /> : null}

      {!hasScore && !completed ? (
        <EmptyState
          title="Match not played yet"
          description="Check back after kickoff for live updates and the final score."
        />
      ) : null}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/fixtures"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-black"
    >
      <ArrowLeft className="h-4 w-4" />
      All fixtures
    </Link>
  );
}

function Scoreboard({ match }: { match: MatchDetailType }) {
  const hasScore = match.scoreA !== null && match.scoreB !== null;
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-navy-800 px-4 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-display uppercase tracking-wider text-muted-foreground">
          <Flag className="h-3 w-3" />
          {STAGE_LABEL[match.stage] ?? match.stage}
          {match.week ? ` · Week ${match.week}` : null}
          {match.day ? ` · Day ${match.day}` : null}
        </span>
        <StatusBadge status={match.status} />
      </div>
      <CardContent className="p-6">
        <div className="grid grid-cols-3 items-center gap-3">
          <PlayerColumn
            id={match.playerAId}
            name={match.playerAName}
            avatarUrl={match.playerAAvatarUrl}
            winner={hasScore && match.winnerId === match.playerAId}
            loser={
              hasScore &&
              match.winnerId !== null &&
              match.winnerId !== match.playerAId
            }
          />
          <ScoreColumn match={match} />
          <PlayerColumn
            id={match.playerBId}
            name={match.playerBName}
            avatarUrl={match.playerBAvatarUrl}
            winner={hasScore && match.winnerId === match.playerBId}
            loser={
              hasScore &&
              match.winnerId !== null &&
              match.winnerId !== match.playerBId
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

interface PlayerColumnProps {
  id: number;
  name: string;
  avatarUrl: string | null;
  winner: boolean;
  loser: boolean;
}

function PlayerColumn({ id, name, avatarUrl, winner, loser }: PlayerColumnProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 text-center",
        loser && "opacity-70",
      )}
    >
      <PlayerChip
        playerId={id}
        name={name}
        avatarUrl={avatarUrl}
        size="md"
      />
      {winner ? (
        <span className="text-display text-xs font-bold uppercase tracking-widest text-gold">
          Winner
        </span>
      ) : null}
    </div>
  );
}

function ScoreColumn({ match }: { match: MatchDetailType }) {
  const hasScore = match.scoreA !== null && match.scoreB !== null;
  const live = match.status === "LIVE";
  if (!hasScore) {
    return (
      <div
        className={cn(
          "px-3 text-center font-display text-sm font-bold uppercase tracking-widest",
          live ? "text-status-live animate-pulse" : "text-muted-foreground",
        )}
      >
        {live ? "LIVE" : "VS"}
      </div>
    );
  }
  const aWon = match.winnerId === match.playerAId;
  const bWon = match.winnerId === match.playerBId;
  return (
    <div className="flex items-center justify-center gap-3 rounded-lg bg-navy-950/60 px-4 py-3">
      <span
        className={cn(
          "font-display text-4xl font-bold tabular-nums sm:text-5xl",
          aWon ? "text-gold" : "text-black",
        )}
      >
        {match.scoreA}
      </span>
      <span className="text-lg text-muted-foreground">:</span>
      <span
        className={cn(
          "font-display text-4xl font-bold tabular-nums sm:text-5xl",
          bWon ? "text-gold" : "text-black",
        )}
      >
        {match.scoreB}
      </span>
    </div>
  );
}

interface InfoCardProps {
  match: MatchDetailType;
  scheduled: Date | null;
}

function InfoCard({ match, scheduled }: InfoCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <h3 className="text-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Match Info
        </h3>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <InfoRow icon={Calendar} label="Stage">
          {STAGE_LABEL[match.stage] ?? match.stage}
        </InfoRow>
        {match.week ? (
          <InfoRow icon={Calendar} label="Week">
            Week {match.week}
            {match.day ? ` · Day ${match.day}` : ""}
          </InfoRow>
        ) : null}
        {scheduled ? (
          <InfoRow icon={Clock} label="Scheduled">
            {formatDayLabel(scheduled)} · {format(scheduled, "h:mm a")}
          </InfoRow>
        ) : (
          <InfoRow icon={Clock} label="Scheduled">
            <span className="text-muted-foreground">Not scheduled</span>
          </InfoRow>
        )}
        <InfoRow icon={Flag} label="Status">
          <StatusBadge status={match.status} />
        </InfoRow>
      </CardContent>
    </Card>
  );
}

interface InfoRowProps {
  icon: typeof Calendar;
  label: string;
  children: React.ReactNode;
}

function InfoRow({ icon: Icon, label, children }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}
      </span>
      <span className="font-medium text-black">{children}</span>
    </div>
  );
}

function ScorersCard({ match }: { match: MatchDetailType }) {
  const hasGoals = match.goals.length > 0;
  const goalsA = match.goals.filter((g) => g.playerId === match.playerAId);
  const goalsB = match.goals.filter((g) => g.playerId === match.playerBId);

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="pb-2">
        <h3 className="text-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Goal Scorers
        </h3>
      </CardHeader>
      <CardContent>
        {hasGoals ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ScorerList
              name={match.playerAName}
              goals={goalsA}
              align="left"
            />
            <ScorerList
              name={match.playerBName}
              goals={goalsB}
              align="right"
            />
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No scorers recorded for this match.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface ScorerListProps {
  name: string;
  goals: GoalSummary[];
  align: "left" | "right";
}

function ScorerList({ name, goals, align }: ScorerListProps) {
  return (
    <div className={cn(align === "right" && "text-right")}>
      <p className="mb-2 truncate text-sm font-medium text-accent">{name}</p>
      {goals.length === 0 ? (
        <p className="text-xs text-muted-foreground">—</p>
      ) : (
        <ul
          className={cn(
            "space-y-1 text-sm text-black",
            align === "right" && "ml-auto inline-block text-right",
          )}
        >
          {goals.map((g, idx) => (
            <li key={idx} className="tabular-nums">
              <span className="font-medium">{g.playerName}</span>
              {g.minute !== null ? (
                <span className="text-muted-foreground"> {g.minute}'</span>
              ) : null}
              {g.ownGoal ? (
                <span className="ml-1 text-xs text-red-400">(OG)</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CardsCard({ match }: { match: MatchDetailType }) {
  const total =
    match.yellowA + match.yellowB + match.redA + match.redB;

  return (
    <Card className="lg:col-span-3">
      <CardHeader className="pb-2">
        <h3 className="text-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Cards
        </h3>
      </CardHeader>
      <CardContent>
        {total > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CardColumn
              name={match.playerAName}
              yellow={match.yellowA}
              red={match.redA}
              align="left"
            />
            <CardColumn
              name={match.playerBName}
              yellow={match.yellowB}
              red={match.redB}
              align="right"
            />
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No cards shown in this match.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface CardColumnProps {
  name: string;
  yellow: number;
  red: number;
  align: "left" | "right";
}

function CardColumn({ name, yellow, red, align }: CardColumnProps) {
  const none = yellow === 0 && red === 0;
  return (
    <div className={cn(align === "right" && "text-right")}>
      <p className="mb-2 truncate text-sm font-medium text-accent">{name}</p>
      {none ? (
        <span className="text-xs text-muted-foreground">—</span>
      ) : (
        <div
          className={cn(
            "flex flex-wrap gap-3",
            align === "right" && "justify-end",
          )}
        >
          {yellow > 0 ? <CardBadge color="yellow" count={yellow} /> : null}
          {red > 0 ? <CardBadge color="red" count={red} /> : null}
        </div>
      )}
    </div>
  );
}

interface CardBadgeProps {
  color: "yellow" | "red";
  count: number;
}

function CardBadge({ color, count }: CardBadgeProps) {
  const rectClass = color === "yellow" ? "bg-amber-400" : "bg-red-500";
  const textClass = color === "yellow" ? "text-amber-300" : "text-red-300";
  const label = color === "yellow" ? "Yellow" : "Red";
  return (
    <span
      className="inline-flex items-center gap-1.5 text-sm"
      title={`${label}: ${count}`}
    >
      <span
        className={cn("h-4 w-3 rounded-[2px]", rectClass)}
        aria-hidden
      />
      <span className={cn("font-semibold tabular-nums", textClass)}>
        {count}
      </span>
    </span>
  );
}

function NotesCard({ notes }: { notes: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <SectionTitle
          kicker=""
          title={
            <span className="inline-flex items-center gap-2 text-base">
              <StickyNote className="h-4 w-4 text-muted-foreground" />
              Notes
            </span>
          }
        />
      </CardHeader>
      <CardContent>
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
          {notes}
        </p>
      </CardContent>
    </Card>
  );
}

function MotmCard({ motm }: { motm: NonNullable<MatchDetailType["motm"]> }) {
  return (
    <Card className="border-gold/40 bg-gradient-to-br from-gold/10 to-navy-900/60">
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/20 text-gold">
          <Award className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="text-display text-xs uppercase tracking-[0.3em] text-gold">
            Man of the Match
          </p>
          <Link
            to={`/players/${motm.id}`}
            className="inline-block"
          >
            <PlayerChip
              playerId={motm.id}
              name={motm.name}
              avatarUrl={motm.avatarUrl}
              size="md"
            />
          </Link>
        </div>
        <Hand className="h-5 w-5 text-gold/60" />
      </CardContent>
    </Card>
  );
}

function formatDayLabel(d: Date): string {
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}
