import { useState } from "react";
import { Trash2 } from "lucide-react";

import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  useEditResult,
  useMatch,
  useSubmitResult,
} from "@/api/hooks/useMatches";
import type { GoalInput, Match, MatchDetail, MatchStage } from "@/api/types";

const STAGE_ABBR: Record<MatchStage, string> = {
  GROUP: "GRP",
  QUARTERFINAL: "QF",
  SEMIFINAL: "SF",
  THIRD_PLACE: "3rd",
  FINAL: "F",
};

interface ResultDialogProps {
  match: Match | null;
  onClose: () => void;
}

/**
 * Result-entry dialog. Opens for UPCOMING / LIVE (first-time submission via
 * POST) and COMPLETED (edit via PUT — refetches MatchDetail to prefill score,
 * MOTM, cards, notes, and per-goal rows).
 */
export function ResultDialog({ match, onClose }: ResultDialogProps) {
  return (
    <Dialog
      open={match !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      {match ? (
        <ResultDialogLoader match={match} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

/**
 * For COMPLETED matches, fetch MatchDetail so goal rows (minute/own-goal) can
 * be prefilled. UPCOMING/LIVE matches have nothing to prefill — skip straight
 * to the body. The body itself remounts on each open because the parent gates
 * with `match ? <Body /> : null`, so local state initializes fresh.
 */
function ResultDialogLoader({ match, onClose }: { match: Match; onClose: () => void }) {
  const isEdit = match.status === "COMPLETED";
  const detailQuery = useMatch(isEdit ? match.id : undefined);
  if (isEdit) {
    if (detailQuery.isLoading) {
      return <Loader label="Loading match…" />;
    }
    if (detailQuery.isError) {
      return (
        <ErrorState
          message={
            detailQuery.error instanceof Error
              ? detailQuery.error.message
              : undefined
          }
          onRetry={() => void detailQuery.refetch()}
        />
      );
    }
    return (
      <ResultDialogBody
        match={match}
        initial={detailQuery.data ?? null}
        onClose={onClose}
      />
    );
  }
  return <ResultDialogBody match={match} initial={null} onClose={onClose} />;
}

interface ResultDialogBodyProps {
  match: Match;
  initial: MatchDetail | null;
  onClose: () => void;
}

function ResultDialogBody({ match, initial, onClose }: ResultDialogBodyProps) {
  const isEdit = match.status === "COMPLETED";
  const submitResult = useSubmitResult();
  const editResult = useEditResult();
  const [scoreA, setScoreA] = useState(
    initial && initial.scoreA != null ? String(initial.scoreA) : "",
  );
  const [scoreB, setScoreB] = useState(
    initial && initial.scoreB != null ? String(initial.scoreB) : "",
  );
  const [motmPlayerId, setMotmPlayerId] = useState<"A" | "B" | "">(
    initial && initial.motmPlayerId != null
      ? initial.motmPlayerId === match.playerAId
        ? "A"
        : "B"
      : "",
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [goals, setGoals] = useState<GoalInput[]>(
    initial
      ? initial.goals.map((g) => ({
          playerId: g.playerId,
          minute: g.minute,
          ownGoal: g.ownGoal,
        }))
      : [],
  );
  const [yellowA, setYellowA] = useState(
    initial ? String(initial.yellowA ?? 0) : "",
  );
  const [yellowB, setYellowB] = useState(
    initial ? String(initial.yellowB ?? 0) : "",
  );
  const [redA, setRedA] = useState(initial ? String(initial.redA ?? 0) : "");
  const [redB, setRedB] = useState(initial ? String(initial.redB ?? 0) : "");

  const addGoal = (who: "A" | "B") =>
    setGoals((cur) => [
      ...cur,
      {
        playerId: who === "A" ? match.playerAId : match.playerBId,
        minute: null,
        ownGoal: false,
      },
    ]);

  const removeGoal = (idx: number) =>
    setGoals((cur) => cur.filter((_, i) => i !== idx));

  const updateGoal = (idx: number, patch: Partial<GoalInput>) =>
    setGoals((cur) => cur.map((g, i) => (i === idx ? { ...g, ...patch } : g)));

  const sa = Number(scoreA) || 0;
  const sb = Number(scoreB) || 0;

  // When admin doesn't add explicit goal rows, synthesize plain goals at submit.
  const buildGoalsPayload = (): GoalInput[] => {
    if (goals.length > 0) return goals;
    const out: GoalInput[] = [];
    for (let i = 0; i < sa; i++) {
      out.push({ playerId: match.playerAId, minute: null, ownGoal: false });
    }
    for (let i = 0; i < sb; i++) {
      out.push({ playerId: match.playerBId, minute: null, ownGoal: false });
    }
    return out;
  };

  const isDraw = sa === sb;
  const knockoutBlock = match.stage !== "GROUP" && isDraw;
  const pending = submitResult.isPending || editResult.isPending;
  const disabled = !scoreA || !scoreB || knockoutBlock || pending;

  const handleSubmit = () => {
    if (knockoutBlock) {
      toast({
        title: "Draw not allowed",
        description: "Knockout matches must have a winner.",
        variant: "destructive",
      });
      return;
    }
    const payload = {
      scoreA: sa,
      scoreB: sb,
      winnerId: isDraw ? null : sa > sb ? match.playerAId : match.playerBId,
      motmPlayerId:
        motmPlayerId === "A"
          ? match.playerAId
          : motmPlayerId === "B"
            ? match.playerBId
            : null,
      notes: notes.trim() || null,
      goals: buildGoalsPayload(),
      yellowA: Number(yellowA) || 0,
      yellowB: Number(yellowB) || 0,
      redA: Number(redA) || 0,
      redB: Number(redB) || 0,
    };
    const mutation = isEdit ? editResult : submitResult;
    mutation.mutate(
      { id: match.id, input: payload },
      {
        onSuccess: () => {
          toast({ title: isEdit ? "Result updated" : "Result submitted" });
          onClose();
        },
        onError: (e) =>
          toast({
            title: isEdit ? "Update failed" : "Submit failed",
            description: e.message,
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>
          {isEdit ? "Edit result" : "Enter result"} — match #{match.id}
        </DialogTitle>
        <DialogDescription>
          {match.playerAName} vs {match.playerBName} ·{" "}
          {STAGE_ABBR[match.stage]}
        </DialogDescription>
      </DialogHeader>

      {isEdit ? (
        <div className="rounded-md border border-amber-500/60 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
          Editing a finished match — standings, scorers, and bracket will
          recompute on save.
        </div>
      ) : (
        <div className="rounded-md border border-red-500/60 bg-red-950/50 px-3 py-2 text-sm font-medium text-red-200">
          <strong className="font-semibold">Final submission:</strong> Once you
          click submit, this result cannot be edited or cleared. Verify the
          score, MOTM, and goal details carefully.
        </div>
      )}

      <div className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">
              {match.playerAName}
            </label>
            <Input
              type="number"
              min={0}
              value={scoreA}
              onChange={(e) => setScoreA(e.target.value)}
            />
          </div>
          <div className="pb-2 text-muted-foreground">–</div>
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground">
              {match.playerBName}
            </label>
            <Input
              type="number"
              min={0}
              value={scoreB}
              onChange={(e) => setScoreB(e.target.value)}
            />
          </div>
        </div>

        {knockoutBlock ? (
          <p className="rounded-md border border-amber-700/60 bg-amber-900/20 px-3 py-2 text-xs text-amber-300">
            Draws are not allowed in knockout matches.
          </p>
        ) : null}

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Man of the match
          </label>
          <Select
            value={motmPlayerId}
            onValueChange={(v) => setMotmPlayerId(v as "A" | "B" | "")}
          >
            <SelectTrigger>
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="A">{match.playerAName}</SelectItem>
              <SelectItem value="B">{match.playerBName}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Cards
          </label>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CardInput
              playerName={match.playerAName}
              yellow={yellowA}
              red={redA}
              onYellow={setYellowA}
              onRed={setRedA}
            />
            <CardInput
              playerName={match.playerBName}
              yellow={yellowB}
              red={redB}
              onYellow={setYellowB}
              onRed={setRedB}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs uppercase tracking-wider text-muted-foreground">
              Goals ({goals.length})
            </label>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" onClick={() => addGoal("A")}>
                + {match.playerAName}
              </Button>
              <Button variant="outline" size="sm" onClick={() => addGoal("B")}>
                + {match.playerBName}
              </Button>
            </div>
          </div>
          {goals.length === 0 ? (
            <p className="rounded-md border border-dashed border-navy-700 px-3 py-2 text-xs text-muted-foreground">
              No goal details. A plain goal will be attributed to each scorer
              based on the scoreline.
            </p>
          ) : (
            <ul className="space-y-2">
              {goals.map((g, idx) => (
                <li
                  key={idx}
                  className="grid grid-cols-[1fr_5rem_auto_auto] items-center gap-2"
                >
                  <Select
                    value={g.playerId === match.playerAId ? "A" : "B"}
                    onValueChange={(v) =>
                      updateGoal(idx, {
                        playerId:
                          v === "A" ? match.playerAId : match.playerBId,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">{match.playerAName}</SelectItem>
                      <SelectItem value="B">{match.playerBName}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    placeholder="min"
                    value={g.minute ?? ""}
                    onChange={(e) =>
                      updateGoal(idx, {
                        minute: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                  <Button
                    variant={g.ownGoal ? "gold" : "outline"}
                    size="sm"
                    onClick={() => updateGoal(idx, { ownGoal: !g.ownGoal })}
                    aria-label="Toggle own goal"
                  >
                    OG
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeGoal(idx)}
                    aria-label="Remove goal"
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Notes
          </label>
          <Textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="gold" disabled={disabled} onClick={handleSubmit}>
          {isEdit ? "Save changes" : "Submit result"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

interface CardInputProps {
  playerName: string;
  yellow: string;
  red: string;
  onYellow: (v: string) => void;
  onRed: (v: string) => void;
}

function CardInput({ playerName, yellow, red, onYellow, onRed }: CardInputProps) {
  return (
    <div className="rounded-md border border-navy-700 bg-navy-900/30 p-3">
      <div className="mb-2 truncate text-xs font-semibold text-black">
        {playerName}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-amber-300">
            <span className="inline-block h-2 w-2 rounded-sm bg-amber-400" />
            Yellow
          </label>
          <Input
            type="number"
            min={0}
            value={yellow}
            onChange={(e) => onYellow(e.target.value)}
            className="border-amber-500/40 focus-visible:ring-amber-500/30"
          />
        </div>
        <div className="space-y-1">
          <label className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-red-300">
            <span className="inline-block h-2 w-2 rounded-sm bg-red-500" />
            Red
          </label>
          <Input
            type="number"
            min={0}
            value={red}
            onChange={(e) => onRed(e.target.value)}
            className="border-red-500/40 focus-visible:ring-red-500/30"
          />
        </div>
      </div>
    </div>
  );
}
