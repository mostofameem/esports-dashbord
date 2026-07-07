import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  /** Large figure (e.g. "12" or "2.4 avg"). */
  value: string | number;
  /** Label below the value (e.g. "Total Goals"). */
  label: string;
  /** Optional supporting text below the label. */
  hint?: string;
  icon?: LucideIcon;
  /** Use the gold/accent treatment for the headline stat. */
  highlight?: boolean;
  className?: string;
}

/** Compact KPI tile — used in dashboard and stats pages. */
export function StatCard({
  value,
  label,
  hint,
  icon: Icon,
  highlight = false,
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        highlight && "border-gold/40 bg-gradient-to-br from-gold/10 to-navy-900/80",
        className,
      )}
    >
      <CardContent className="flex items-center gap-4 p-5">
        {Icon ? (
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-md",
              highlight ? "bg-gold/20 text-gold" : "bg-accent/15 text-accent",
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
        <div className="min-w-0">
          <div
            className={cn(
              "text-display text-2xl font-bold leading-none sm:text-3xl",
              highlight ? "text-gold" : "text-black",
            )}
          >
            {value}
          </div>
          <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          {hint ? (
            <div className="mt-0.5 truncate text-xs text-muted-foreground/80">
              {hint}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
