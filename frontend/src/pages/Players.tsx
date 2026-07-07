import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Users } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { PlayerChip } from "@/components/PlayerChip";
import { SectionTitle } from "@/components/SectionTitle";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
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
import { useGroups } from "@/api/hooks/useGroups";
import { usePlayers } from "@/api/hooks/usePlayers";
import type { Player } from "@/api/types";
import { cn } from "@/lib/utils";

type SortKey = "name" | "rank" | "points" | "wins" | "gf" | "gd";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "rank", label: "Rank" },
  { value: "points", label: "Points" },
  { value: "wins", label: "Wins" },
  { value: "gf", label: "Goals For" },
  { value: "gd", label: "Goal Diff" },
];

export default function Players() {
  const [query, setQuery] = useState("");
  const [groupId, setGroupId] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("name");

  const playersQuery = usePlayers();
  const groupsQuery = useGroups();

  const filtered = useMemo(() => {
    const all = playersQuery.data ?? [];
    const q = query.trim().toLowerCase();
    return all
      .filter((p) => (groupId === "all" ? true : String(p.groupId) === groupId))
      .filter((p) => (q ? p.name.toLowerCase().includes(q) : true))
      .sort((a, b) => compareBy(sort, a, b));
  }, [playersQuery.data, query, groupId, sort]);

  if (playersQuery.isLoading || groupsQuery.isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading players…" />
      </div>
    );
  }
  if (playersQuery.isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={
            playersQuery.error instanceof Error
              ? playersQuery.error.message
              : undefined
          }
          onRetry={() => void playersQuery.refetch()}
        />
      </div>
    );
  }

  const groups = groupsQuery.data ?? [];
  const groupName = (id: number | null) =>
    id === null ? "Unassigned" : groups.find((g) => g.id === id)?.name ?? `Group ${id}`;

  return (
    <div className="container mx-auto space-y-6 px-4 py-8">
      <SectionTitle
        kicker="Roster"
        title="Players"
        description="Every player in the tournament, searchable and sortable."
      />

      <FiltersBar
        query={query}
        setQuery={setQuery}
        groupId={groupId}
        setGroupId={setGroupId}
        groups={groups.map((g) => ({ id: g.id, name: g.name }))}
        sort={sort}
        setSort={setSort}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No players found"
          description={
            (playersQuery.data ?? []).length === 0
              ? "Players will appear here once the admin adds them."
              : "No players match your filters."
          }
        />
      ) : (
        <PlayersTable players={filtered} groupName={groupName} />
      )}
    </div>
  );
}

interface FiltersBarProps {
  query: string;
  setQuery: (v: string) => void;
  groupId: string;
  setGroupId: (v: string) => void;
  groups: { id: number; name: string }[];
  sort: SortKey;
  setSort: (v: SortKey) => void;
}

function FiltersBar({
  query,
  setQuery,
  groupId,
  setGroupId,
  groups,
  sort,
  setSort,
}: FiltersBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search players…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={groupId} onValueChange={setGroupId}>
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="All groups" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All groups</SelectItem>
          {groups.map((g) => (
            <SelectItem key={g.id} value={String(g.id)}>
              {g.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface PlayersTableProps {
  players: Player[];
  groupName: (id: number | null) => string;
}

function PlayersTable({ players, groupName }: PlayersTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-navy-700 hover:bg-transparent">
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>Player</TableHead>
                <TableHead>Group</TableHead>
                <TableHead className="text-center">P</TableHead>
                <TableHead className="text-center">W</TableHead>
                <TableHead className="text-center">D</TableHead>
                <TableHead className="text-center">L</TableHead>
                <TableHead className="text-center">GF</TableHead>
                <TableHead className="text-center">GD</TableHead>
                <TableHead className="text-center font-display text-gold">Pts</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.map((p, idx) => (
                <TableRow key={p.id} className="border-navy-800">
                  <TableCell className="text-center font-display font-bold text-muted-foreground">
                    {p.rank ?? idx + 1}
                  </TableCell>
                  <TableCell>
                    <Link to={`/players/${p.id}`}>
                      <PlayerChip
                        playerId={p.id}
                        name={p.name}
                        avatarUrl={p.avatarUrl}
                        size="sm"
                        plain
                      />
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {groupName(p.groupId)}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {p.played}
                  </TableCell>
                  <TableCell className="text-center text-black tabular-nums">
                    {p.wins}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {p.draws}
                  </TableCell>
                  <TableCell className="text-center text-muted-foreground tabular-nums">
                    {p.losses}
                  </TableCell>
                  <TableCell className="text-center text-black tabular-nums">
                    {p.gf}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-center tabular-nums",
                      p.gd > 0
                        ? "text-status-safe"
                        : p.gd < 0
                          ? "text-status-eliminated"
                          : "text-muted-foreground",
                    )}
                  >
                    {p.gd > 0 ? "+" : ""}
                    {p.gd}
                  </TableCell>
                  <TableCell className="text-center font-display font-bold text-gold tabular-nums">
                    {p.points}
                  </TableCell>
                  <TableCell className="text-center">
                    <StatusBadge status={p.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function compareBy(sort: SortKey, a: Player, b: Player): number {
  switch (sort) {
    case "name":
      return a.name.localeCompare(b.name);
    case "rank": {
      const ar = a.rank ?? Number.MAX_SAFE_INTEGER;
      const br = b.rank ?? Number.MAX_SAFE_INTEGER;
      return ar - br;
    }
    case "points":
      return b.points - a.points;
    case "wins":
      return b.wins - a.wins;
    case "gf":
      return b.gf - a.gf;
    case "gd":
      return b.gd - a.gd;
    default:
      return 0;
  }
}
