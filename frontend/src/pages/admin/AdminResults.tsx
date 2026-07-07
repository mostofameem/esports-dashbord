import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, ClipboardList, Pencil, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useAdminMatches, useClearResult, useSubmitResult } from "@/api/hooks/useMatches";
import { useMatch } from "@/api/hooks/useMatches";
import type { GoalInput, Match, MatchStage, MatchStatus } from "@/api/types";

const STATUS_OPTIONS: { value: MatchStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "LIVE", label: "Live" },
  { value: "COMPLETED", label: "Completed" },
];

const STAGE_OPTIONS: { value: MatchStage | "ALL"; label: string }[] = [
  { value: "ALL", label: "All stages" },
  { value: "GROUP", label: "Group" },
  { value: "QUARTERFINAL", label: "Quarterfinal" },
  { value: "SEMIFINAL", label: "Semifinal" },
  { value: "THIRD_PLACE", label: "Third place" },
  { value: "FINAL", label: "Final" },
];

const SIZE_OPTIONS = [10, 20, 50] as const;

const STAGE_ABBR: Record<Match["stage"], string> = {
  GROUP: "GRP",
  QUARTERFINAL: "QF",
  SEMIFINAL: "SF",
  THIRD_PLACE: "3rd",
  FINAL: "F",
};

export default function AdminResults() {
  const [stage, setStage] = useState<MatchStage | "ALL">("ALL");
  const [status, setStatus] = useState<MatchStatus | "ALL">("UPCOMING");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState<number>(20);

  // Reset to first page whenever the active filter set or page size changes —
  // otherwise the user could end up on a page that no longer exists.
  useEffect(() => {
    setPage(0);
  }, [stage, status, size]);

  // Server-side filter + pagination. useAdminMatches sorts by displayOrder
  // on the server (= match number), so the table reads top-to-bottom in the
  // same order the admin reordered them on /admin/fixtures.
  const matchesQuery = useAdminMatches({
    stage: stage === "ALL" ? undefined : stage,
    status: status === "ALL" ? undefined : status,
    page,
    size,
  });
  const [editing, setEditing] = useState<Match | null>(null);

  if (matchesQuery.isLoading) {
    return <Loader label="Loading matches…" />;
  }
  if (matchesQuery.isError) {
    return (
      <ErrorState
        message={
          matchesQuery.error instanceof Error ? matchesQuery.error.message : undefined
        }
        onRetry={() => void matchesQuery.refetch()}
      />
    );
  }

  const data = matchesQuery.data;
  const matches = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const currentPage = data?.number ?? 0;
  const isFirst = currentPage <= 0;
  const isLast = currentPage >= totalPages - 1;

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Admin"
        title="Result entry"
        description="Submit scores, scorers, and man-of-the-match."
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Stage:</span>
        <Select
          value={stage}
          onValueChange={(v) => setStage(v as MatchStage | "ALL")}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STAGE_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">Status:</span>
        <Select
          value={status}
          onValueChange={(v) => setStatus(v as MatchStatus | "ALL")}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ml-auto text-sm text-muted-foreground">Per page:</span>
        <Select
          value={String(size)}
          onValueChange={(v) => setSize(Number(v))}
        >
          <SelectTrigger className="w-20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SIZE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {matches.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matches"
          description="Try a different stage/status filter, or schedule matches first."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-navy-700 hover:bg-transparent">
                    <TableHead className="w-16 text-center">Stage</TableHead>
                    <TableHead>Players</TableHead>
                    <TableHead>Scheduled</TableHead>
                    <TableHead className="text-center">Score</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.map((m) => (
                    <TableRow key={m.id} className="border-navy-800">
                      <TableCell className="text-center font-display text-xs uppercase text-muted-foreground">
                        {STAGE_ABBR[m.stage]}
                      </TableCell>
                      <TableCell className="text-sm text-black">
                        {m.playerAName}
                        <span className="px-1 text-muted-foreground">vs</span>
                        {m.playerBName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {m.scheduledAt
                          ? format(parseISO(m.scheduledAt), "MMM d, h:mm a")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        {m.status === "COMPLETED"
                          ? `${m.scoreA ?? 0} - ${m.scoreB ?? 0}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={m.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {(m.status === "UPCOMING" || m.status === "LIVE") && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditing(m)}
                              aria-label="Enter result"
                            >
                              <ClipboardList className="h-4 w-4" />
                            </Button>
                          )}
                          {m.status === "COMPLETED" && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditing(m)}
                                aria-label="Edit result"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <ClearResultButton match={m} />
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {totalElements} match{totalElements === 1 ? "" : "es"} · page{" "}
            {currentPage + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isFirst}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isLast}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      <ResultDialog match={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function ClearResultButton({ match }: { match: Match }) {
  const clearResult = useClearResult();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Clear result"
        className="text-red-400 hover:text-red-300"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear result for match #{match.id}?</DialogTitle>
            <DialogDescription>
              Match returns to UPCOMING, goals are deleted, and standings are
              recomputed. Knockout advancement is not rolled back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                clearResult.mutate(match.id, {
                  onSuccess: () => {
                    toast({ title: "Result cleared" });
                    setOpen(false);
                  },
                  onError: (e) =>
                    toast({
                      title: "Clear failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              Clear result
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface ResultDialogProps {
  match: Match | null;
  onClose: () => void;
}

function ResultDialog({ match, onClose }: ResultDialogProps) {
  return (
    <Dialog
      open={match !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      {match ? (
        <ResultDialogBody match={match} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function ResultDialogBody({ match, onClose }: { match: Match; onClose: () => void }) {
  // Load the detail (with goals + MOTM + notes) so we can pre-fill on edit.
  const detailQuery = useMatch(match.id);
  const submitResult = useSubmitResult();
  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [motmPlayerId, setMotmPlayerId] = useState<"A" | "B" | "">("");
  const [notes, setNotes] = useState("");
  const [goals, setGoals] = useState<GoalInput[]>([]);

  // Pre-fill once detail loads (or when opening fresh on UPCOMING match).
  useEffect(() => {
    if (match.status === "COMPLETED" && detailQuery.data) {
      const d = detailQuery.data;
      setScoreA(String(d.scoreA ?? 0));
      setScoreB(String(d.scoreB ?? 0));
      if (d.motmPlayerId === match.playerAId) setMotmPlayerId("A");
      else if (d.motmPlayerId === match.playerBId) setMotmPlayerId("B");
      else setMotmPlayerId("");
      setNotes(d.notes ?? "");
      setGoals(
        d.goals.map((g) => ({
          playerId: g.playerId,
          minute: g.minute,
          ownGoal: g.ownGoal,
        })),
      );
    } else {
      setScoreA("");
      setScoreB("");
      setMotmPlayerId("");
      setNotes("");
      setGoals([]);
    }
  }, [match.id, match.status, detailQuery.data, match.playerAId, match.playerBId]);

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
  const disabled = !scoreA || !scoreB || knockoutBlock || submitResult.isPending;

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
    };
    submitResult.mutate(
      { id: match.id, input: payload },
      {
        onSuccess: () => {
          toast({
            title:
              match.status === "COMPLETED"
                ? "Result updated"
                : "Result submitted",
          });
          onClose();
        },
        onError: (e) =>
          toast({
            title: "Submit failed",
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
          {match.status === "COMPLETED" ? "Edit" : "Enter"} result — match #
          {match.id}
        </DialogTitle>
        <DialogDescription>
          {match.playerAName} vs {match.playerBName} ·{" "}
          {STAGE_ABBR[match.stage]}
        </DialogDescription>
      </DialogHeader>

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
          {match.status === "COMPLETED" ? "Update result" : "Submit result"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
