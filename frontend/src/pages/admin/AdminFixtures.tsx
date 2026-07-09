import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  ArrowRightLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wand2,
} from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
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
import { toast } from "@/hooks/use-toast";
import { useGroups } from "@/api/hooks/useGroups";
import {
  useAdminMatches,
  useDeleteMatch,
  useDeleteMatches,
  useReorderMatches,
  useUpdateMatch,
} from "@/api/hooks/useMatches";
import type { Match, MatchStage } from "@/api/types";
import { cn, parseBdLocalToUtc, toBdWallClock } from "@/lib/utils";

const PAGE_SIZE = 20;

// Module-level empty array so `data ?? EMPTY_MATCHES` keeps referential
// stability across renders (TanStack returns stable `data`, but the literal
// `[]` would create a new array on every render).
const EMPTY_MATCHES: Match[] = [];

const STAGE_OPTIONS: { value: MatchStage | "ALL"; label: string }[] = [
  { value: "ALL", label: "All stages" },
  { value: "GROUP", label: "Group" },
  { value: "QUARTERFINAL", label: "Quarterfinal" },
  { value: "SEMIFINAL", label: "Semifinal" },
  { value: "THIRD_PLACE", label: "Third place" },
  { value: "FINAL", label: "Final" },
];

const STAGE_ABBR: Record<MatchStage, string> = {
  GROUP: "GRP",
  QUARTERFINAL: "QF",
  SEMIFINAL: "SF",
  THIRD_PLACE: "3rd",
  FINAL: "F",
};

export default function AdminFixtures() {
  // Server is already sorting by displayOrder via useAdminMatches; we still
  // filter stage + groupId + player-search client-side so the URL/cache stays
  // simple.
  const [stage, setStage] = useState<MatchStage | "ALL">("ALL");
  const [groupId, setGroupId] = useState<number | "ALL">("ALL");
  const [search, setSearch] = useState("");
  // size=200 effectively loads the whole tournament (max ~50 matches) so the
  // swap-by-number reorder UI can index into the full sorted list. Tightly
  // bounded server-side by MAX_PAGE_SIZE.
  const matchesQuery = useAdminMatches({ size: 200 });
  const groupsQuery = useGroups();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Match | null>(null);
  const [deleting, setDeleting] = useState<Match | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Swap-based reorder. Hook is unconditional (rules of hooks); the actual
  // swap logic lives in handleSwap below. The query arg mirrors useAdminMatches
  // so the optimistic update targets the right cache entry.
  const reorderMatches = useReorderMatches({ size: 200 });

  // Reset to first page whenever the active filter set changes — otherwise
  // the user could end up on a page that no longer exists after narrowing.
  useEffect(() => {
    setPage(1);
  }, [stage, groupId, search]);

  if (matchesQuery.isLoading || groupsQuery.isLoading) {
    return <Loader label="Loading fixtures…" />;
  }
  if (matchesQuery.isError) {
    return (
      <ErrorState
        message={
          matchesQuery.error instanceof Error
            ? matchesQuery.error.message
            : undefined
        }
        onRetry={() => void matchesQuery.refetch()}
      />
    );
  }

  const allMatches = matchesQuery.data?.content ?? EMPTY_MATCHES;
  const normalizedSearch = search.trim().toLowerCase();
  const matches = allMatches.filter((m) => {
    if (stage !== "ALL" && m.stage !== stage) return false;
    if (groupId !== "ALL" && m.groupId !== groupId) return false;
    if (normalizedSearch) {
      const a = (m.playerAName ?? "").toLowerCase();
      const b = (m.playerBName ?? "").toLowerCase();
      if (!a.includes(normalizedSearch) && !b.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });
  const groups = groupsQuery.data ?? [];
  const groupName = (id: number | null) =>
    id === null
      ? "—"
      : groups.find((g) => g.id === id)?.name ?? `Group ${id}`;

  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, matches.length);
  const pageMatches = matches.slice(startIdx, endIdx);

  const selectableMatches = pageMatches.filter((m) => m.status === "UPCOMING");
  const allSelected =
    selectableMatches.length > 0
    && selectableMatches.every((m) => selectedIds.has(m.id));

  const toggleAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(selectableMatches.map((m) => m.id)),
    );
  };
  const toggleOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const clearSelection = () => setSelectedIds(new Set());

  // Match number = 1-indexed position in the UNFILTERED list (allMatches),
  // which is sorted by displayOrder on the server. This is the stored value
  // the user is editing — it stays stable when stage/group/search filters
  // narrow the visible rows, so "match #5" is always match #5 regardless
  // of what's filtered into view.
  const matchNumberOf = (id: number) => {
    const idx = allMatches.findIndex((m) => m.id === id);
    return idx === -1 ? 0 : idx + 1;
  };

  // Swap `fromMatch` with whichever match currently holds match number
  // `toNumber` in the unfiltered list. Only the two displayOrders change;
  // every other row keeps its position. Works across pages and across the
  // search filter — the target lookup uses allMatches, not the filtered
  // view, so the user can renumber into a position that isn't currently
  // visible.
  const handleSwap = (fromMatch: Match, toNumber: number) => {
    if (toNumber < 1 || toNumber > allMatches.length) return;
    const toMatch = allMatches[toNumber - 1];
    if (!toMatch || toMatch.id === fromMatch.id) return;
    if (fromMatch.status !== "UPCOMING" || toMatch.status !== "UPCOMING") {
      toast({
        title: "Can only swap upcoming matches",
        description: "Matches that are LIVE, COMPLETED, or CANCELLED are locked in place.",
        variant: "destructive",
      });
      return;
    }
    reorderMatches.mutate(
      [
        { id: fromMatch.id, displayOrder: toMatch.displayOrder },
        { id: toMatch.id, displayOrder: fromMatch.displayOrder },
      ],
      {
        onError: (e) =>
          toast({
            title: "Swap failed",
            description: e.message,
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Schedule"
        title="Fixture management"
        description="Review, edit, and remove scheduled matches."
        actions={
          <Button variant="gold" onClick={() => setGenerateOpen(true)}>
            <Wand2 className="h-4 w-4" />
            Generate
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Filters:</span>
        <Select
          value={stage}
          onValueChange={(v) => setStage(v as MatchStage | "ALL")}
        >
          <SelectTrigger className="w-44">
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
        <Select
          value={String(groupId)}
          onValueChange={(v) => setGroupId(v === "ALL" ? "ALL" : Number(v))}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All groups</SelectItem>
            {groups.map((g) => (
              <SelectItem key={g.id} value={String(g.id)}>
                {g.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player vs player…"
            className="w-64 pl-8"
            aria-label="Search matches by player name"
          />
        </div>
      </div>

      {selectedIds.size > 0 ? (
        <div className="flex items-center justify-between rounded-md border border-amber-700/60 bg-amber-900/20 px-4 py-2">
          <span className="text-sm text-amber-200">
            {selectedIds.size} selected
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={clearSelection}>
              Clear
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete selected
            </Button>
          </div>
        </div>
      ) : null}

      {matches.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No fixtures"
          description="Generate fixtures for the group stage, or check back after matches are scheduled."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-navy-700 hover:bg-transparent">
                    <TableHead className="w-24 text-center">Match #</TableHead>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-navy-700 bg-navy-950"
                        checked={allSelected}
                        onChange={toggleAll}
                        disabled={selectableMatches.length === 0}
                        aria-label="Select all upcoming matches on this page"
                      />
                    </TableHead>
                    <TableHead className="w-16 text-center">Stage</TableHead>
                    <TableHead>Players</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead className="text-center">Week/Day</TableHead>
                    <TableHead>Scheduled</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageMatches.map((m) => {
                    const isUpcoming = m.status === "UPCOMING";
                    return (
                      <TableRow key={m.id} className="border-navy-800">
                        <TableCell className="text-center">
                          <MatchNumberCell
                            position={matchNumberOf(m.id)}
                            total={allMatches.length}
                            disabled={!isUpcoming}
                            onSwap={(toNumber) => handleSwap(m, toNumber)}
                          />
                        </TableCell>
                        <TableCell>
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-navy-700 bg-navy-950"
                            checked={selectedIds.has(m.id)}
                            onChange={() => toggleOne(m.id)}
                            disabled={!isUpcoming}
                            aria-label={`Select match ${m.id}`}
                          />
                        </TableCell>
                        <TableCell className="text-center font-display text-xs uppercase text-muted-foreground">
                          {STAGE_ABBR[m.stage]}
                        </TableCell>
                        <TableCell className="text-sm text-black">
                          {m.playerAName ?? `Player ${m.playerAId}`}
                          <span className="px-1 text-muted-foreground">vs</span>
                          {m.playerBName ?? `Player ${m.playerBId}`}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {groupName(m.groupId)}
                        </TableCell>
                        <TableCell className="text-center text-xs text-muted-foreground">
                          {m.week || m.day
                            ? `${m.week ?? "-"} / ${m.day ?? "-"}`
                            : "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {m.scheduledAt
                            ? format(toBdWallClock(parseISO(m.scheduledAt)), "MMM d, h:mm a")
                            : "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <StatusBadge status={m.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={!isUpcoming}
                              onClick={() => setEditing(m)}
                              aria-label="Edit schedule"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={!isUpcoming}
                              onClick={() => setDeleting(m)}
                              aria-label="Delete match"
                              className={cn(
                                !isUpcoming
                                  ? "text-muted-foreground"
                                  : "text-red-400 hover:text-red-300",
                              )}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between border-t border-navy-800 px-4 py-3 text-sm">
              <span className="text-muted-foreground">
                Showing {startIdx + 1}–{endIdx} of {matches.length}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <span className="text-muted-foreground">
                  Page {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <ScheduleDialog match={editing} onClose={() => setEditing(null)} />
      <DeleteMatchDialog
        match={deleting}
        onClose={() => setDeleting(null)}
      />
      <GenerateDialog open={generateOpen} onClose={() => setGenerateOpen(false)} />
      <BulkDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        selectedIds={selectedIds}
        onClear={clearSelection}
      />
    </div>
  );
}

interface MatchNumberCellProps {
  position: number;
  total: number;
  disabled: boolean;
  onSwap: (newPos: number) => void;
}

/**
 * Inline-editable position number. Click the swap icon to enter edit mode,
 * type a new position, press Enter to swap with that match. Escape / blur
 * exits without changes. Uncontrolled — the input's defaultValue is read on
 * mount, so a failed swap (where position doesn't change) lets the user
 * retry without state churn.
 */
function MatchNumberCell({
  position,
  total,
  disabled,
  onSwap,
}: MatchNumberCellProps) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="flex items-center justify-center gap-1">
        <span className="text-sm tabular-nums text-muted-foreground">
          {position}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          disabled={disabled}
          onClick={() => setEditing(true)}
          aria-label={`Reorder match at position ${position}`}
        >
          <ArrowRightLeft className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <input
      type="number"
      autoFocus
      defaultValue={position}
      min={1}
      max={total}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          const newPos = Number((e.target as HTMLInputElement).value);
          if (Number.isFinite(newPos)) onSwap(newPos);
          setEditing(false);
        } else if (e.key === "Escape") {
          setEditing(false);
        }
      }}
      onBlur={() => setEditing(false)}
      className="w-14 rounded border border-navy-700 bg-navy-950 px-1 py-0.5 text-center text-sm text-black"
    />
  );
}

interface BulkDeleteDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  selectedIds: Set<number>;
  onClear: () => void;
}

function BulkDeleteDialog({
  open,
  onOpenChange,
  selectedIds,
  onClear,
}: BulkDeleteDialogProps) {
  const deleteMatches = useDeleteMatches();
  const count = selectedIds.size;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {count} matches?</DialogTitle>
          <DialogDescription>
            This permanently deletes the selected UPCOMING matches. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={deleteMatches.isPending || count === 0}
            onClick={() => {
              const ids = Array.from(selectedIds);
              deleteMatches.mutate(ids, {
                onSuccess: () => {
                  toast({ title: `${ids.length} matches deleted` });
                  onClear();
                  onOpenChange(false);
                },
                onError: (e) =>
                  toast({
                    title: "Bulk delete failed",
                    description: e.message,
                    variant: "destructive",
                  }),
              });
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete {count} matches
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ScheduleDialogProps {
  match: Match | null;
  onClose: () => void;
}

function ScheduleDialog({ match, onClose }: ScheduleDialogProps) {
  const updateMatch = useUpdateMatch();
  const [week, setWeek] = useState("");
  const [day, setDay] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  // re-init when match changes
  const key = match?.id;
  if (match && (week === "" && day === "" && scheduledAt === "")) {
    // no-op; values set on open via effect-like trick
  }

  return (
    <Dialog
      open={match !== null}
      onOpenChange={(o) => {
        if (!o) {
          setWeek("");
          setDay("");
          setScheduledAt("");
          onClose();
        }
      }}
    >
      {match ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule match #{match.id}</DialogTitle>
            <DialogDescription>
              Set week, day, and kickoff time. Players and stage are fixed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Week
                </label>
                <Input
                  type="number"
                  min={1}
                  defaultValue={match.week ?? ""}
                  onChange={(e) => setWeek(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Day
                </label>
                <Input
                  type="number"
                  min={1}
                  defaultValue={match.day ?? ""}
                  onChange={(e) => setDay(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground">
                Kickoff
              </label>
              <Input
                type="datetime-local"
                defaultValue={
                  match.scheduledAt
                    ? format(toBdWallClock(parseISO(match.scheduledAt)), "yyyy-MM-dd'T'HH:mm")
                    : ""
                }
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={() => {
                const input: {
                  week?: number | null;
                  day?: number | null;
                  scheduledAt?: string | null;
                } = {};
                if (week) input.week = Number(week);
                if (day) input.day = Number(day);
                if (scheduledAt) input.scheduledAt = parseBdLocalToUtc(scheduledAt).toISOString();
                updateMatch.mutate(
                  { id: match.id, input },
                  {
                    onSuccess: () => {
                      toast({ title: "Match updated" });
                      onClose();
                    },
                    onError: (e) =>
                      toast({
                        title: "Update failed",
                        description: e.message,
                        variant: "destructive",
                      }),
                  },
                );
              }}
            >
              Save schedule
            </Button>
          </DialogFooter>
          {/* key forces a remount when match changes so defaultValues refresh */}
          <span className="hidden">{key}</span>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

interface DeleteMatchDialogProps {
  match: Match | null;
  onClose: () => void;
}

function DeleteMatchDialog({ match, onClose }: DeleteMatchDialogProps) {
  const deleteMatch = useDeleteMatch();
  return (
    <Dialog open={match !== null} onOpenChange={(o) => !o && onClose()}>
      {match ? (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete match #{match.id}?</DialogTitle>
            <DialogDescription>
              Only upcoming matches can be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deleteMatch.mutate(match.id, {
                  onSuccess: () => {
                    toast({ title: "Match deleted" });
                    onClose();
                  },
                  onError: (e) =>
                    toast({
                      title: "Delete failed",
                      description: e.message,
                      variant: "destructive",
                    }),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              Delete match
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

interface GenerateDialogProps {
  open: boolean;
  onClose: () => void;
}

function GenerateDialog({ open, onClose }: GenerateDialogProps) {
  // The full fixture config requires date + days/week + matches/day + time slots.
  // We provide a minimal default: today + 3 days/week + 4 matches/day + 18:00/18:30/19:00/19:30 + 4 weeks.
  // The admin can generate per-group or all at once.
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate round-robin fixtures</DialogTitle>
          <DialogDescription>
            Generates double round-robin matches within groups using sensible
            defaults (today, 3 days/week, 4 matches/day, 6 PM slots, 4 weeks
            max). For finer control, configure the schedule after generation.
          </DialogDescription>
        </DialogHeader>
        <GenerateDialogBody onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function GenerateDialogBody({ onClose }: { onClose: () => void }) {
  const groups = useGroups();
  const [generating, setGenerating] = useState(false);

  const buildConfig = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return {
      startDate: today.toISOString(),
      daysPerWeek: 3,
      matchesPerDay: 4,
      timeSlots: ["18:00", "18:30", "19:00", "19:30"],
      weeksToSpreadAcross: 4,
    };
  };

  const handleGenerateAll = async () => {
    setGenerating(true);
    try {
      const { api } = await import("@/api/client");
      await api.post("/admin/fixtures/generate-all", buildConfig());
      toast({ title: "Fixtures generated" });
      onClose();
    } catch (e) {
      toast({
        title: "Generation failed",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateGroup = async (groupId: number, name: string) => {
    setGenerating(true);
    try {
      const { api } = await import("@/api/client");
      await api.post("/admin/fixtures/generate-group", buildConfig(), {
        params: { groupId },
      });
      toast({ title: `Fixtures generated for ${name}` });
      onClose();
    } catch (e) {
      toast({
        title: "Generation failed",
        description: e instanceof Error ? e.message : undefined,
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const groupList = groups.data ?? [];

  return (
    <div className="space-y-3">
      <Button
        variant="gold"
        className="w-full"
        disabled={generating}
        onClick={handleGenerateAll}
      >
        <Plus className="h-4 w-4" />
        Generate for all groups
      </Button>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          Or pick a single group:
        </p>
        {groupList.length === 0 ? (
          <p className="text-sm text-muted-foreground">No groups yet.</p>
        ) : (
          groupList.map((g) => (
            <Button
              key={g.id}
              variant="outline"
              className="w-full justify-start"
              disabled={generating || g.players.length < 2}
              onClick={() => handleGenerateGroup(g.id, g.name)}
            >
              {g.name}{" "}
              <span className="text-xs text-muted-foreground">
                ({g.players.length} players)
              </span>
            </Button>
          ))
        )}
      </div>
    </div>
  );
}
