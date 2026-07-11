import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Calendar,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { ResultDialog } from "@/components/admin/ResultDialog";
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
  // simple. No pagination — the tournament is bounded at ~50 matches and the
  // backend caps page size at 200.
  const [stage, setStage] = useState<MatchStage | "ALL">("ALL");
  const [groupId, setGroupId] = useState<number | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const matchesQuery = useAdminMatches({ size: 200 });
  const groupsQuery = useGroups();
  const [editing, setEditing] = useState<Match | null>(null);
  const [enteringResult, setEnteringResult] = useState<Match | null>(null);
  const [deleting, setDeleting] = useState<Match | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Drag-driven reorder. Hook is unconditional (rules of hooks); payload arg
  // mirrors useAdminMatches so the optimistic update targets the right cache.
  const reorderMatches = useReorderMatches({ size: 200 });

  // PointerSensor with a small distance constraint lets clicks on row buttons
  // (Pencil / Trash / Trophy) pass through without starting a drag.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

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
  const anyFilterActive =
    stage !== "ALL" || groupId !== "ALL" || normalizedSearch !== "";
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

  const selectableMatches = matches.filter((m) => m.status === "UPCOMING");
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

  // Reorder committed only when no filter narrows the view — reordering a
  // filtered subset would shuffle global displayOrder in confusing ways.
  // After arrayMove, reassign sequential displayOrders (0..n-1) and send
  // only the items whose value actually changed.
  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = allMatches.findIndex((m) => m.id === active.id);
    const newIndex = allMatches.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(allMatches, oldIndex, newIndex);
    const updates: { id: number; displayOrder: number }[] = [];
    reordered.forEach((m, i) => {
      if (m.displayOrder !== i) updates.push({ id: m.id, displayOrder: i });
    });
    if (updates.length === 0) return;
    reorderMatches.mutate(updates, {
      onError: (e) =>
        toast({
          title: "Reorder failed",
          description: e.message,
          variant: "destructive",
        }),
    });
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Schedule"
        title="Fixture management"
        description="Click an upcoming or live match row to enter its result, or double-click a finished match to edit. Drag to reorder, pencil to reschedule."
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

      {anyFilterActive ? (
        <p className="text-xs text-amber-300">
          Filters are active — rows are tinted. Reordering within a filtered
          view shifts the global display order; clear filters to see the full
          list.
        </p>
      ) : null}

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
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <Table>
                  <TableHeader>
                    <TableRow className="border-navy-700 hover:bg-transparent">
                      <TableHead className="w-20 text-center">Match #</TableHead>
                      <TableHead className="w-10">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-navy-700 bg-navy-950"
                          checked={allSelected}
                          onChange={toggleAll}
                          disabled={selectableMatches.length === 0}
                          aria-label="Select all upcoming matches"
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
                    <SortableContext
                      items={matches.map((m) => m.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {matches.map((m) => (
                        <SortableMatchRow
                          key={m.id}
                          match={m}
                          matchNumber={matchNumberOf(m.id)}
                          groupName={groupName(m.groupId)}
                          selected={selectedIds.has(m.id)}
                          onToggle={() => toggleOne(m.id)}
                          onEditSchedule={() => setEditing(m)}
                          onDelete={() => setDeleting(m)}
                          onRowClick={() => setEnteringResult(m)}
                          onRowDoubleClick={() => setEnteringResult(m)}
                          tinted={anyFilterActive}
                        />
                      ))}
                    </SortableContext>
                  </TableBody>
                </Table>
              </DndContext>
            </div>
            <div className="border-t border-navy-800 px-4 py-3 text-sm text-muted-foreground">
              Showing {matches.length} of {allMatches.length} matches
            </div>
          </CardContent>
        </Card>
      )}

      <ScheduleDialog match={editing} onClose={() => setEditing(null)} />
      <ResultDialog
        match={enteringResult}
        onClose={() => setEnteringResult(null)}
      />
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

interface SortableMatchRowProps {
  match: Match;
  matchNumber: number;
  groupName: string;
  selected: boolean;
  onToggle: () => void;
  onEditSchedule: () => void;
  onDelete: () => void;
  // Single-click opens the result dialog for UPCOMING/LIVE matches.
  onRowClick: () => void;
  // Double-click opens the result dialog in edit mode for COMPLETED matches.
  onRowDoubleClick: () => void;
  // Visual tint applied to every row when filters narrow the view.
  tinted: boolean;
}

function SortableMatchRow({
  match,
  matchNumber,
  groupName,
  selected,
  onToggle,
  onEditSchedule,
  onDelete,
  onRowClick,
  onRowDoubleClick,
  tinted,
}: SortableMatchRowProps) {
  const isUpcoming = match.status === "UPCOMING";
  const isLive = match.status === "LIVE";
  const isCompleted = match.status === "COMPLETED";
  const canEnterResult = isUpcoming || isLive;
  // Any match is draggable regardless of status — no validation on reorder.
  const {
    attributes,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: match.id });

  const handleRowClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    // Skip if the click landed on an interactive child (drag handle,
    // checkbox, schedule/delete buttons) — those have their own handlers.
    // We deliberately do NOT include `[role='button']` in the selector:
    // dnd-kit's useSortable spreads `role="button"` onto the row itself for
    // a11y, which would otherwise match `closest()` and silently swallow
    // every click.
    const target = e.target as HTMLElement;
    if (target.closest("button, input, a")) return;
    if (!canEnterResult) return;
    onRowClick();
  };

  const handleRowDoubleClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, input, a")) return;
    if (!isCompleted) return;
    onRowDoubleClick();
  };

  return (
    <TableRow
      ref={setNodeRef}
      onClick={canEnterResult ? handleRowClick : undefined}
      onDoubleClick={isCompleted ? handleRowDoubleClick : undefined}
      className={cn(
        "border-navy-800",
        tinted && "bg-amber-500/5",
        isDragging && "opacity-50",
        (canEnterResult || isCompleted) &&
          "cursor-pointer hover:bg-navy-800/40",
      )}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      {...attributes}
    >
      <TableCell className="text-center">
        <div className="flex items-center justify-center gap-1">
          <button
            ref={setActivatorNodeRef}
            {...listeners}
            type="button"
            className="cursor-grab text-muted-foreground hover:text-black active:cursor-grabbing"
            aria-label={`Drag match ${match.id} to reorder`}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {matchNumber}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-navy-700 bg-navy-950"
          checked={selected}
          onChange={onToggle}
          disabled={!isUpcoming}
          aria-label={`Select match ${match.id}`}
        />
      </TableCell>
      <TableCell className="text-center font-display text-xs uppercase text-muted-foreground">
        {STAGE_ABBR[match.stage]}
      </TableCell>
      <TableCell className="text-sm text-black">
        {match.playerAName ?? `Player ${match.playerAId}`}
        <span className="px-1 text-muted-foreground">vs</span>
        {match.playerBName ?? `Player ${match.playerBId}`}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {groupName}
      </TableCell>
      <TableCell className="text-center text-xs text-muted-foreground">
        {match.week || match.day
          ? `${match.week ?? "-"} / ${match.day ?? "-"}`
          : "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {match.scheduledAt
          ? format(toBdWallClock(parseISO(match.scheduledAt)), "MMM d, h:mm a")
          : "—"}
      </TableCell>
      <TableCell className="text-center">
        <StatusBadge status={match.status} />
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            disabled={!isUpcoming}
            onClick={onEditSchedule}
            aria-label="Edit schedule"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={!isUpcoming}
            onClick={onDelete}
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
