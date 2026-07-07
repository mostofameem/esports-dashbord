import { useEffect, useState } from "react";
import { CheckCircle2, Flag, Play, RotateCcw, Settings as SettingsIcon } from "lucide-react";

import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { SectionTitle } from "@/components/SectionTitle";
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
import { toast } from "@/hooks/use-toast";
import { usePlayers } from "@/api/hooks/usePlayers";
import {
  useAdvanceStage,
  useCompleteTournament,
  useResetTournament,
  useStartTournament,
  useTournament,
  useUpdateTournament,
} from "@/api/hooks/useTournament";
import type { Stage } from "@/api/types";

const STAGE_FLOW: Stage[] = [
  "REGISTRATION",
  "GROUP_STAGE",
  "KNOCKOUT",
  "COMPLETED",
];

const STAGE_LABEL: Record<Stage, string> = {
  REGISTRATION: "Registration",
  GROUP_STAGE: "Group stage",
  KNOCKOUT: "Knockout",
  COMPLETED: "Completed",
};

export default function AdminSettings() {
  const { data, isLoading, isError, error, refetch } = useTournament();

  if (isLoading) return <Loader label="Loading tournament…" />;
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }
  return <SettingsView tournament={data} />;
}

function SettingsView({
  tournament,
}: {
  tournament: NonNullable<ReturnType<typeof useTournament>["data"]>;
}) {
  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Admin"
        title="Tournament settings"
        description="Rename the tournament, manage stage transitions, and reset."
      />

      <NameCard />
      <LifecycleCard currentStage={tournament.currentStage} />
      <ResetCard />
    </div>
  );
}

function NameCard() {
  const { data } = useTournament();
  const update = useUpdateTournament();
  const [name, setName] = useState("");

  useEffect(() => {
    if (data) setName(data.name);
  }, [data]);

  if (!data) return null;

  const dirty = name.trim().length > 0 && name !== data.name;

  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-accent" />
          <h2 className="text-display text-lg font-bold text-accent">
            Tournament name
          </h2>
        </div>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={255}
        />
        <div className="flex justify-end">
          <Button
            variant="gold"
            disabled={!dirty || update.isPending}
            onClick={() =>
              update.mutate(
                { name: name.trim() },
                {
                  onSuccess: () =>
                    toast({ title: "Tournament renamed" }),
                  onError: (e) =>
                    toast({
                      title: "Rename failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                },
              )
            }
          >
            Save name
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function LifecycleCard({ currentStage }: { currentStage: Stage }) {
  const start = useStartTournament();
  const advance = useAdvanceStage();
  const complete = useCompleteTournament();
  const [advanceTarget, setAdvanceTarget] = useState<Stage | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);

  const currentIndex = STAGE_FLOW.indexOf(currentStage);
  const nextStage = currentIndex < STAGE_FLOW.length - 1
    ? STAGE_FLOW[currentIndex + 1]
    : null;

  const canStart = currentStage === "REGISTRATION";
  const canAdvance = nextStage !== null && currentStage !== "COMPLETED" && nextStage !== "COMPLETED";
  const canComplete = currentStage === "KNOCKOUT";

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center gap-2">
          <Play className="h-4 w-4 text-accent" />
          <h2 className="text-display text-lg font-bold text-accent">
            Stage management
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STAGE_FLOW.map((s, idx) => {
            const done = idx < currentIndex;
            const active = idx === currentIndex;
            return (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={
                    "flex items-center gap-1 rounded-full px-3 py-1 text-xs " +
                    (active
                      ? "bg-gold/20 text-gold"
                      : done
                        ? "bg-emerald-900/40 text-emerald-300"
                        : "bg-navy-800 text-muted-foreground")
                  }
                >
                  {done ? <CheckCircle2 className="h-3 w-3" /> : null}
                  {STAGE_LABEL[s]}
                </div>
                {idx < STAGE_FLOW.length - 1 ? (
                  <div className="h-px w-6 bg-navy-700" />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="gold"
            disabled={!canStart || start.isPending}
            onClick={() =>
              start.mutate(undefined, {
                onSuccess: () => toast({ title: "Tournament started" }),
                onError: (e) =>
                  toast({
                    title: "Could not start",
                    description: e.message,
                    variant: "destructive",
                  }),
              })
            }
          >
            <Play className="h-4 w-4" />
            Start tournament
          </Button>

          <Button
            variant="outline"
            disabled={!canAdvance || advance.isPending}
            onClick={() => nextStage && setAdvanceTarget(nextStage)}
          >
            {nextStage
              ? `Advance to ${STAGE_LABEL[nextStage]}`
              : "No further stages"}
          </Button>

          <Button
            variant="outline"
            disabled={!canComplete || complete.isPending}
            onClick={() => setCompleteOpen(true)}
          >
            <Flag className="h-4 w-4" />
            Complete tournament
          </Button>
        </div>
      </CardContent>

      <AdvanceDialog
        target={advanceTarget}
        onClose={() => setAdvanceTarget(null)}
        onConfirm={() =>
          advanceTarget &&
          advance.mutate(advanceTarget, {
            onSuccess: () => {
              toast({ title: `Advanced to ${STAGE_LABEL[advanceTarget]}` });
              setAdvanceTarget(null);
            },
            onError: (e) =>
              toast({
                title: "Advance failed",
                description: e.message,
                variant: "destructive",
              }),
          })
        }
      />
      <CompleteDialog
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
      />
    </Card>
  );
}

function AdvanceDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: Stage | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Advance to {target ? STAGE_LABEL[target] : "—"}?</DialogTitle>
          <DialogDescription>
            Stage transitions are forward-only. Once you advance, you cannot
            return to a previous stage without resetting.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="gold" onClick={onConfirm}>
            Advance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CompleteDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const players = usePlayers();
  const complete = useCompleteTournament();
  const [championId, setChampionId] = useState("");

  const list = players.data ?? [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Complete tournament</DialogTitle>
          <DialogDescription>
            Crown the champion and end the tournament. This should follow the
            final match — only do this manually if needed.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-muted-foreground">
            Champion
          </label>
          <Select
            value={championId}
            onValueChange={(v) => setChampionId(v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pick a player" />
            </SelectTrigger>
            <SelectContent>
              {list.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="gold"
            disabled={!championId || complete.isPending}
            onClick={() =>
              championId &&
              complete.mutate(Number(championId), {
                onSuccess: () => {
                  toast({ title: "Tournament complete" });
                  setChampionId("");
                  onClose();
                },
                onError: (e) =>
                  toast({
                    title: "Could not complete",
                    description: e.message,
                    variant: "destructive",
                  }),
              })
            }
          >
            <Flag className="h-4 w-4" />
            Crown champion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ResetCard() {
  const reset = useResetTournament();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const confirmed = confirmText === "RESET";

  return (
    <Card className="border-red-900/60">
      <CardContent className="space-y-3 p-6">
        <div className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4 text-red-400" />
          <h2 className="text-display text-lg font-bold text-red-300">
            Danger zone
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Resetting wipes the tournament back to DRAFT/REGISTRATION: matches,
          goals, and the champion are cleared, and cached player stats are
          zeroed. <strong>This cannot be undone.</strong>
        </p>
        <div className="flex justify-end">
          <Button
            variant="destructive"
            disabled={reset.isPending}
            onClick={() => setOpen(true)}
          >
            <RotateCcw className="h-4 w-4" />
            Reset tournament
          </Button>
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset tournament?</DialogTitle>
            <DialogDescription>
              Type <code className="text-gold">RESET</code> to confirm. All
              matches, goals, and champion history will be deleted.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="RESET"
          />
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setConfirmText("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!confirmed || reset.isPending}
              onClick={() =>
                reset.mutate("RESET", {
                  onSuccess: () => {
                    toast({ title: "Tournament reset" });
                    setOpen(false);
                    setConfirmText("");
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
              Reset everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
