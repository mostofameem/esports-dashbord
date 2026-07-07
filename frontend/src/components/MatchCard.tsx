import { Link } from "react-router-dom";
import { format, isToday, isTomorrow, parseISO } from "date-fns";
import { Clock, Swords } from "lucide-react";

import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { PlayerChip } from "@/components/PlayerChip";
import type { Match, MatchStage } from "@/api/types";
import { cn, toUtcWallClock } from "@/lib/utils";

const STAGE_ABBR: Record<MatchStage, string> = {
  GROUP: "GRP",
  QUARTERFINAL: "QF",
  SEMIFINAL: "SF",
  THIRD_PLACE: "3rd",
  FINAL: "F",
};

interface MatchCardProps {
  match: Match;
  /** Show the scheduled time-of-day instead of date. Default true for upcoming. */
  showTime?: boolean;
  /** Highlight as the next upcoming match (e.g. dashboard "Next Match"). */
  highlight?: boolean;
  /** 1-indexed match number to display in the meta strip (e.g. "#3"). Omit to hide. */
  matchNumber?: number;
  className?: string;
}

/**
 * Single fixture card. Three visual states keyed off {@code match.status}:
 *
 * <ul>
 *   <li>{@code UPCOMING} — vs divider, scheduled time, no score</li>
 *   <li>{@code LIVE} — pulsing red badge, current score, "LIVE" border</li>
 *   <li>{@code COMPLETED} — final score, winner highlight</li>
 *   <li>{@code CANCELLED} — struck-through players</li>
 * </ul>
 */
export function MatchCard({
  match,
  showTime = true,
  highlight = false,
  matchNumber,
  className,
}: MatchCardProps) {
  const status = match.status;
  const live = status === "LIVE";
  const completed = status === "COMPLETED";
  const cancelled = status === "CANCELLED";
  const hasScore = match.scoreA !== null && match.scoreB !== null;

  const scheduled = match.scheduledAt ? toUtcWallClock(parseISO(match.scheduledAt)) : null;
  const dayLabel = scheduled ? formatDayLabel(scheduled) : null;
  const timeLabel = scheduled ? format(scheduled, "h:mm a") : null;

  return (
    <Link
      to={`/matches/${match.id}`}
      className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 rounded-lg"
    >
      <Card
        className={cn(
          "overflow-hidden transition-all hover:border-accent/60 hover:shadow-lg hover:shadow-accent/10",
          highlight && "border-gold/50 bg-gradient-to-br from-gold/10 to-navy-900/80",
          live && "border-status-live/60 ring-1 ring-status-live/40",
          cancelled && "opacity-60",
          className,
        )}
      >
        {/* Meta strip */}
        <div className="flex items-center justify-between gap-2 border-b border-navy-800 px-3 py-2 text-xs sm:px-4">
          <span className="inline-flex min-w-0 items-center gap-1.5 font-display uppercase tracking-wider text-muted-foreground">
            <Swords className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {matchNumber ? `#${matchNumber} · ` : ""}
              {STAGE_ABBR[match.stage]}
              {match.week ? ` · WK ${match.week}` : null}
              {match.day ? ` · D${match.day}` : null}
            </span>
          </span>
          <StatusBadge status={status} />
        </div>

        {/* Player row */}
        <div className="flex items-center justify-between gap-2 p-4 sm:gap-3">
          <div className="min-w-0 flex-1">
            <PlayerChip
              playerId={match.playerAId}
              name={match.playerAName}
              avatarUrl={match.playerAAvatarUrl}
              plain
              size="sm"
              className="w-full"
            />
          </div>

          <ScoreColumn
            hasScore={hasScore}
            scoreA={match.scoreA}
            scoreB={match.scoreB}
            live={live}
            completed={completed}
            winnerId={match.winnerId}
            playerAId={match.playerAId}
            playerBId={match.playerBId}
          />

          <div className="min-w-0 flex-1">
            <PlayerChip
              playerId={match.playerBId}
              name={match.playerBName}
              avatarUrl={match.playerBAvatarUrl}
              plain
              size="sm"
              className="w-full"
            />
          </div>
        </div>

        {/* Footer: time */}
        {showTime && scheduled ? (
          <div className="flex items-center justify-center gap-1.5 border-t border-navy-800 px-3 py-2 text-xs text-muted-foreground sm:px-4">
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {dayLabel}
              {timeLabel ? ` · ${timeLabel}` : ""}
            </span>
          </div>
        ) : null}
      </Card>
    </Link>
  );
}

interface ScoreColumnProps {
  hasScore: boolean;
  scoreA: number | null;
  scoreB: number | null;
  live: boolean;
  completed: boolean;
  winnerId: number | null;
  playerAId: number;
  playerBId: number;
}

function ScoreColumn({
  hasScore,
  scoreA,
  scoreB,
  live,
  completed,
  winnerId,
  playerAId,
  playerBId,
}: ScoreColumnProps) {
  if (!hasScore) {
    return (
      <div
        className={cn(
          "shrink-0 px-2 text-center font-display text-xs font-bold uppercase tracking-widest sm:px-3",
          live ? "text-status-live animate-pulse" : "text-muted-foreground",
        )}
      >
        {live ? "LIVE" : "VS"}
      </div>
    );
  }
  const aWon = completed && winnerId === playerAId;
  const bWon = completed && winnerId === playerBId;
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-md bg-navy-950/60 px-2 py-1.5 sm:px-3">
      <span
        className={cn(
          "font-display text-xl font-bold tabular-nums",
          aWon ? "text-gold" : "text-black",
        )}
      >
        {scoreA}
      </span>
      <span className="text-xs text-muted-foreground">:</span>
      <span
        className={cn(
          "font-display text-xl font-bold tabular-nums",
          bWon ? "text-gold" : "text-black",
        )}
      >
        {scoreB}
      </span>
    </div>
  );
}

function formatDayLabel(d: Date): string {
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}
