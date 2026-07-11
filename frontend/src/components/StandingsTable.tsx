import { Link } from "react-router-dom";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StandingRow } from "@/api/types";
import { cn } from "@/lib/utils";

interface StandingsTableProps {
  rows: StandingRow[];
  /** Highlight the top-N rows (e.g. qualifying spots). Default 2. */
  qualifyingSpots?: number;
  /** Reduce to a compact mobile-friendly layout (hides GD/GA columns). */
  compact?: boolean;
  className?: string;
}

/**
 * Full standings table — P / W / D / L / GF / GA / GD / Pts, with a status badge.
 *
 * <p>Used on the groups page and the player profile's group section.
 */
export function StandingsTable({
  rows,
  qualifyingSpots = 2,
  compact = false,
  className,
}: StandingsTableProps) {
  return (
    <div className={cn("overflow-x-auto rounded-lg border border-navy-700", className)}>
      <Table>
        <TableHeader>
          <TableRow className="border-navy-700 hover:bg-transparent">
            <TableHead className="w-10 text-center">#</TableHead>
            <TableHead>Player</TableHead>
            <TableHead className="text-center">P</TableHead>
            <TableHead className="text-center">W</TableHead>
            <TableHead className="text-center">D</TableHead>
            <TableHead className="text-center">L</TableHead>
            <TableHead className="text-center">GF</TableHead>
            {compact ? null : (
              <>
                <TableHead className="text-center">GA</TableHead>
                <TableHead className="text-center">GD</TableHead>
                <TableHead className="text-center text-amber-300">YC</TableHead>
                <TableHead className="text-center text-red-300">RC</TableHead>
                <TableHead className="text-center">FP</TableHead>
              </>
            )}
            <TableHead className="text-center font-display text-gold">Pts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, idx) => {
            const qualifies = idx < qualifyingSpots;
            return (
              <TableRow
                key={row.player.id}
                className={cn(
                  "border-navy-800",
                  qualifies && "bg-gold/5 hover:bg-gold/10",
                )}
              >
                <TableCell
                  className={cn(
                    "text-center font-display font-bold",
                    qualifies ? "text-gold" : "text-muted-foreground",
                  )}
                >
                  {idx + 1}
                </TableCell>
                <TableCell>
                  <Link
                    to={`/players/${row.player.id}`}
                    className="font-medium text-black hover:text-accent"
                  >
                    {row.player.name}
                  </Link>
                </TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {row.played}
                </TableCell>
                <TableCell className="text-center text-black">{row.wins}</TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {row.draws}
                </TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {row.losses}
                </TableCell>
                <TableCell className="text-center text-black">{row.gf}</TableCell>
                {compact ? null : (
                  <>
                    <TableCell className="text-center text-muted-foreground">
                      {row.ga}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-center",
                        row.gd > 0
                          ? "text-status-safe"
                          : row.gd < 0
                            ? "text-status-eliminated"
                            : "text-muted-foreground",
                      )}
                    >
                      {row.gd > 0 ? "+" : ""}
                      {row.gd}
                    </TableCell>
                    <TableCell className="text-center text-amber-300">
                      {row.yellowCards || 0}
                    </TableCell>
                    <TableCell className="text-center text-red-300">
                      {row.redCards || 0}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      {row.fairPlayPoints || 0}
                    </TableCell>
                  </>
                )}
                <TableCell className="text-center font-display font-bold text-gold">
                  {row.points}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
