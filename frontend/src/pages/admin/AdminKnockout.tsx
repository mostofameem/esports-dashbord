import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trophy, Wand2, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { ChampionCelebration } from "@/components/ChampionCelebration";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  useBracket,
  useGenerateBracket,
  useResetBracket,
} from "@/api/hooks/useKnockout";
import type { Bracket, BracketSeed, Match } from "@/api/types";
import { cn } from "@/lib/utils";

/** Slots selectable for each QF seed position. Letter = group, digit = finisher (1 or 2). */
const SEED_SLOTS = ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2"] as const;

/** Cross-pool pattern — the historical default, loaded every time the dialog opens. */
const DEFAULT_SEED: { a: string; b: string }[] = [
  { a: "A1", b: "D2" },
  { a: "B1", b: "C2" },
  { a: "C1", b: "B2" },
  { a: "D1", b: "A2" },
];

export default function AdminKnockout() {
  const { data, isLoading, isError, error, refetch } = useBracket();

  if (isLoading) return <Loader label="Loading bracket…" />;
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  return <AdminBracketView bracket={data} />;
}

function AdminBracketView({ bracket }: { bracket: Bracket }) {
  const generate = useGenerateBracket();
  const reset = useResetBracket();
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Seed picker state — reset to the default cross-pool pattern every time
  // the dialog opens so the admin always starts from a known baseline.
  const [seed, setSeed] = useState<{ a: string; b: string }[]>(DEFAULT_SEED);
  useEffect(() => {
    if (confirmGenerate) setSeed(DEFAULT_SEED);
  }, [confirmGenerate]);

  // Swap-on-select: when the admin picks a slot already used in another
  // dropdown, the two slots swap places. This keeps all 8 slots unique
  // invariant (so the user can freely reshuffle without greyscaled options).
  const setSlot = (idx: number, field: "a" | "b", slot: string) => {
    setSeed((cur) => {
      const next = cur.map((p) => ({ ...p }));
      const oldValue = next[idx][field];
      for (let j = 0; j < next.length; j++) {
        if (next[j].a === slot) {
          next[j].a = oldValue;
          break;
        }
        if (next[j].b === slot) {
          next[j].b = oldValue;
          break;
        }
      }
      next[idx][field] = slot;
      return next;
    });
  };

  const hasBracket =
    bracket.generated ||
    bracket.quarterfinals.length > 0 ||
    bracket.finalMatch !== null;

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Bracket"
        title="Knockout management"
        description="Seed the bracket from group standings, then enter results."
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={reset.isPending}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="gold"
              disabled={generate.isPending}
              onClick={() => setConfirmGenerate(true)}
            >
              <Wand2 className="h-4 w-4" />
              {hasBracket ? "Regenerate" : "Generate"}
            </Button>
          </div>
        }
      />

      {!hasBracket && bracket.champion === null ? (
        <EmptyState
          icon={Trophy}
          title="Bracket not generated"
          description="Once the group stage is over, generate the bracket to seed QF/SF/Final/Third-place slots from group standings."
        />
      ) : (
        <>
          {bracket.champion ? (
            <ChampionCelebration champion={bracket.champion} />
          ) : null}
          {bracket.champion ? (
            <Card className="border-gold/50 bg-gradient-to-br from-gold/15 via-navy-900 to-navy-950">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold/20 text-gold">
                  <Trophy className="h-8 w-8" />
                </div>
                <div className="flex-1">
                  <p className="text-display text-xs uppercase tracking-[0.3em] text-gold">
                    Champion
                  </p>
                  <PlayerChip
                    playerId={bracket.champion.playerId}
                    name={bracket.champion.name}
                    avatarUrl={bracket.champion.avatarUrl}
                    size="md"
                  />
                </div>
              </CardContent>
            </Card>
          ) : null}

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
        </>
      )}

      <Dialog open={confirmGenerate} onOpenChange={setConfirmGenerate}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {hasBracket ? "Regenerate bracket?" : "Generate bracket?"}
            </DialogTitle>
            <DialogDescription>
              {hasBracket
                ? "This wipes all existing knockout matches and reseeds. Group results are not affected."
                : "Pick the four quarterfinal pairings from group standings. Letter = group, digit = finisher (1 = winner, 2 = runner-up)."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            {seed.map((pair, i) => (
              <SeedRow
                key={i}
                label={`QF${i + 1}`}
                pair={pair}
                onSetA={(slot) => setSlot(i, "a", slot)}
                onSetB={(slot) => setSlot(i, "b", slot)}
              />
            ))}
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmGenerate(false)}>
              Cancel
            </Button>
            <Button
              variant="gold"
              disabled={generate.isPending || !seedValid(seed)}
              onClick={() =>
                generate.mutate(
                  { quarterfinals: seed } satisfies BracketSeed,
                  {
                    onSuccess: () => {
                      toast({ title: "Bracket generated" });
                      setConfirmGenerate(false);
                    },
                    onError: (e) =>
                      toast({
                        title: "Generation failed",
                        description: e.message,
                        variant: "destructive",
                      }),
                  },
                )
              }
            >
              <Wand2 className="h-4 w-4" />
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset knockout bracket?</DialogTitle>
            <DialogDescription>
              Removes all knockout matches (QF, SF, third place, final) and
              clears the champion. Use this before regenerating after a result
              correction.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={reset.isPending}
              onClick={() =>
                reset.mutate(undefined, {
                  onSuccess: (count) => {
                    toast({
                      title: "Bracket reset",
                      description: `${count} match(es) removed.`,
                    });
                    setConfirmReset(false);
                  },
                  onError: (e) =>
                    toast({
                      title: "Reset failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                })
              }
            >
              <RotateCcw className="h-4 w-4" />
              Reset bracket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
  const aWon = hasScore && match.winnerId === match.playerAId;
  const bWon = hasScore && match.winnerId === match.playerBId;
  const aLost = hasScore && match.winnerId !== null && !aWon;
  const bLost = hasScore && match.winnerId !== null && !bWon;
  const isTBD = match.playerAId === 0 || match.playerBId === 0;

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

interface SeedRowProps {
  label: string;
  pair: { a: string; b: string };
  onSetA: (slot: string) => void;
  onSetB: (slot: string) => void;
}

function SeedRow({ label, pair, onSetA, onSetB }: SeedRowProps) {
  return (
    <div className="grid grid-cols-[3rem_1fr_auto_1fr] items-center gap-2">
      <span className="font-display text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <Select value={pair.a} onValueChange={onSetA}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SEED_SLOTS.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-xs text-muted-foreground">vs</span>
      <Select value={pair.b} onValueChange={onSetB}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SEED_SLOTS.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** All 4 pairs present, no empty slot, no a==b within a row, all 8 slots unique. */
function seedValid(seed: { a: string; b: string }[]): boolean {
  if (seed.length !== 4) return false;
  if (seed.some((p) => !p.a || !p.b || p.a === p.b)) return false;
  const all = seed.flatMap((p) => [p.a, p.b]);
  return new Set(all).size === all.length;
}
