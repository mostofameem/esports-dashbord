import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Optional CTA — e.g. "Create player" or "Generate fixtures". */
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

/** "Nothing here yet" placeholder for empty data views. */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-navy-700 bg-navy-900/40 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-800 text-muted-foreground">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-display text-lg font-semibold text-black">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? (
        <Button onClick={action.onClick} variant="gold" className="mt-5">
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
