import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { ChampionCelebration } from "@/components/ChampionCelebration";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { useBracket } from "@/api/hooks/useKnockout";
import type { Bracket, Match } from "@/api/types";
import { cn } from "@/lib/utils";

export default function Knockout() {
  const { data, isLoading, isError, error, refetch } = useBracket();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading bracket…" />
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

  return <BracketView bracket={data} />;
}

function BracketView({ bracket }: { bracket: Bracket }) {
  if (!bracket.generated && bracket.champion === null) {
    return (
      <div className="container mx-auto space-y-6 px-4 py-8">
        <SectionTitle
          kicker="Knockout"
          title="Bracket"
          description="Quarterfinals, semifinals, third place, and the final."
        />
        <EmptyState
          icon={Trophy}
          title="Bracket not generated yet"
          description="The knockout bracket appears here once the admin generates it after the group stage ends."
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      <SectionTitle
        kicker="Knockout"
        title="Bracket"
        description="Quarterfinals → Semifinals → Final. Plus the third-place playoff."
      />

      {bracket.champion ? <ChampionCelebration champion={bracket.champion} /> : null}
      {bracket.champion ? <ChampionCard champion={bracket.champion} /> : null}

      <BracketGrid bracket={bracket} />
    </div>
  );
}

function ChampionCard({
  champion,
}: {
  champion: NonNullable<Bracket["champion"]>;
}) {
  return (
    <Card className="border-gold/50 bg-gradient-to-br from-gold/15 via-navy-900 to-navy-950">
      <CardContent className="flex items-center gap-4 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/20 text-gold">
          <Trophy className="h-8 w-8" />
        </div>
        <div className="flex-1">
          <p className="text-display text-xs uppercase tracking-[0.3em] text-gold">
            Champion
          </p>
          <Link to={`/players/${champion.playerId}`} className="inline-block">
            <PlayerChip
              playerId={champion.playerId}
              name={champion.name}
              avatarUrl={champion.avatarUrl}
              size="md"
            />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function BracketGrid({ bracket }: { bracket: Bracket }) {
  return (
    <div className="space-y-6">
      <RoundColumn title="Quarterfinals" matches={bracket.quarterfinals} />
      <RoundColumn title="Semifinals" matches={bracket.semifinals} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RoundColumn
          title="Third Place"
          matches={bracket.thirdPlace ? [bracket.thirdPlace] : []}
          compact
        />
        <RoundColumn
          title="Final"
          matches={bracket.finalMatch ? [bracket.finalMatch] : []}
          compact
        />
      </div>
    </div>
  );
}

interface RoundColumnProps {
  title: string;
  matches: Match[];
  compact?: boolean;
}

function RoundColumn({ title, matches, compact = false }: RoundColumnProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <h3 className="text-display text-lg font-bold text-accent">{title}</h3>
        <div className="h-px flex-1 bg-gradient-to-r from-navy-700 to-transparent" />
      </div>
      {matches.length === 0 ? (
        <p className="rounded-md border border-dashed border-navy-700 bg-navy-900/40 px-4 py-6 text-center text-sm text-muted-foreground">
          To be decided.
        </p>
      ) : (
        <div
          className={cn(
            "grid gap-3",
            compact
              ? "grid-cols-1"
              : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4",
          )}
        >
          {matches.map((m) => (
            <BracketMatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </section>
  );
}

function BracketMatchCard({ match }: { match: Match }) {
  const hasScore = match.scoreA !== null && match.scoreB !== null;
  const isTBD = match.playerAId === 0 || match.playerBId === 0;
  const aWon = hasScore && match.winnerId === match.playerAId;
  const bWon = hasScore && match.winnerId === match.playerBId;
  const aLost = hasScore && match.winnerId !== null && !aWon;
  const bLost = hasScore && match.winnerId !== null && !bWon;

  return (
    <Link
      to={`/matches/${match.id}`}
      className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 rounded-lg"
    >
      <Card className="h-full transition-all hover:border-accent/60">
        <div className="flex items-center justify-between border-b border-navy-800 px-3 py-1.5 text-xs">
          <span className="font-display uppercase tracking-wider text-muted-foreground">
            Match #{match.id}
          </span>
          <StatusBadge status={match.status} />
        </div>
        <CardContent className="space-y-2 p-3">
          <PlayerSlot
            name={match.playerAName}
            score={match.scoreA}
            won={aWon}
            lost={aLost}
            tbd={isTBD && !match.playerAName}
          />
          <PlayerSlot
            name={match.playerBName}
            score={match.scoreB}
            won={bWon}
            lost={bLost}
            tbd={isTBD && !match.playerBName}
          />
        </CardContent>
      </Card>
    </Link>
  );
}

interface PlayerSlotProps {
  name: string;
  score: number | null;
  won: boolean;
  lost: boolean;
  tbd: boolean;
}

function PlayerSlot({ name, score, won, lost, tbd }: PlayerSlotProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-md px-2 py-1.5",
        won && "bg-gold/10",
        lost && "opacity-50",
      )}
    >
      <div className="min-w-0 flex-1">
        {tbd ? (
          <span className="text-sm italic text-muted-foreground">TBD</span>
        ) : (
          <span
            className={cn(
              "block truncate text-sm font-medium",
              won ? "text-gold" : "text-black",
            )}
          >
            {name}
          </span>
        )}
      </div>
      <span
        className={cn(
          "font-display text-lg font-bold tabular-nums",
          won ? "text-gold" : "text-black",
          score === null && "text-transparent",
        )}
      >
        {score ?? "–"}
      </span>
    </div>
  );
}
