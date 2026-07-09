import { Link } from "react-router-dom";
import { Clock, Flame } from "lucide-react";
import { format, isToday, isTomorrow, parseISO } from "date-fns";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Match, MatchStage } from "@/api/types";
import { cn, toBdWallClock } from "@/lib/utils";

const STAGE_ABBR: Record<MatchStage, string> = {
  GROUP: "Group",
  QUARTERFINAL: "QF",
  SEMIFINAL: "SF",
  THIRD_PLACE: "3rd",
  FINAL: "Final",
};

interface Props {
  match: Match;
}

/**
 * Hero presentation of the next upcoming match for the dashboard spotlight.
 * Bigger and louder than a regular MatchCard — warm fire gradient on the cool
 * slate canvas, pulsing "Up Next" badge, oversized avatars, and a gradient
 * "VS" between the two players.
 */
export function NextMatchSpotlight({ match }: Props) {
  const scheduled = match.scheduledAt ? toBdWallClock(parseISO(match.scheduledAt)) : null;
  const dayLabel = scheduled ? formatDayLabel(scheduled) : "Unscheduled";
  const timeLabel = scheduled ? format(scheduled, "h:mm a") : null;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500/15 via-white to-gold/20 p-6 ring-1 ring-inset ring-orange-400/40 shadow-[0_10px_40px_-12px_rgba(251,146,60,0.4)] sm:p-8">
      {/* Warm radial wash from the top — the "spotlight" */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_120%_at_50%_-30%,_rgba(251,191,36,0.28),_transparent_65%)]"
      />

      {/* Header: pulsing "Up Next" + match meta */}
      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/50 bg-orange-500/15 px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.25em] text-orange-700">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-600" />
          </span>
          Up Next
        </span>
        <span className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {STAGE_ABBR[match.stage]} · #{match.id}
        </span>
      </div>

      {/* Player VS Player */}
      <div className="relative mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
        <SpotlightPlayer
          to={`/players/${match.playerAId}`}
          name={match.playerAName}
          avatarUrl={match.playerAAvatarUrl}
        />

        <div className="flex flex-col items-center px-3 sm:px-4">
          <Flame className="mb-1 h-5 w-5 text-orange-500" aria-hidden strokeWidth={2.5} />
          <span className="bg-gradient-to-br from-orange-500 via-gold to-orange-500 bg-clip-text pe-1 font-display text-3xl font-black italic tracking-tight text-transparent drop-shadow-[0_0_12px_rgba(251,191,36,0.35)] sm:pe-2 sm:text-5xl">
            VS
          </span>
        </div>

        <SpotlightPlayer
          to={`/players/${match.playerBId}`}
          name={match.playerBName}
          avatarUrl={match.playerBAvatarUrl}
          flip
        />
      </div>

      {/* Footer: scheduled time */}
      <div className="relative mt-6 flex items-center justify-center gap-2 text-sm">
        <Clock className="h-4 w-4 text-orange-600" />
        <span className="font-semibold text-black">{dayLabel}</span>
        {timeLabel && (
          <span className="text-muted-foreground">· {timeLabel}</span>
        )}
      </div>
    </div>
  );
}

interface SpotlightPlayerProps {
  to: string;
  name: string;
  avatarUrl: string | null;
  flip?: boolean;
}

function SpotlightPlayer({ to, name, avatarUrl, flip }: SpotlightPlayerProps) {
  const initial = (name ?? "?").charAt(0).toUpperCase();
  return (
    <Link
      to={to}
      className={cn(
        "group flex flex-col items-center text-center sm:flex-row sm:text-left",
        flip && "sm:flex-row-reverse sm:text-right",
      )}
    >
      <Avatar className="h-16 w-16 ring-4 ring-orange-400/40 transition-all group-hover:scale-105 group-hover:ring-orange-400/80 sm:h-24 sm:w-24">
        {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
        <AvatarFallback className="bg-orange-500/15 font-display text-xl font-bold text-orange-700">
          {initial}
        </AvatarFallback>
      </Avatar>
      <div className={cn("mt-2 sm:mt-0", !flip && "sm:ml-4", flip && "sm:mr-4")}>
        <span className="block max-w-[10rem] truncate font-display text-base font-bold uppercase tracking-wide text-black sm:max-w-none sm:text-2xl">
          {name}
        </span>
      </div>
    </Link>
  );
}

function formatDayLabel(d: Date): string {
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE, MMM d");
}
