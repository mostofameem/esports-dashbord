import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionTitleProps {
  /** Eyebrow / kicker — small label above the title (e.g. "GROUP A"). */
  kicker?: string;
  title: ReactNode;
  /** Optional supporting copy below the title. */
  description?: ReactNode;
  /** Right-aligned actions (filter pills, buttons, "view all" link). */
  actions?: ReactNode;
  className?: string;
}

/** Page-section heading with optional kicker, description, and actions slot. */
export function SectionTitle({
  kicker,
  title,
  description,
  actions,
  className,
}: SectionTitleProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="space-y-1">
        {kicker ? (
          <p className="text-display text-xs uppercase tracking-[0.25em] text-gold">
            {kicker}
          </p>
        ) : null}
        <h2 className="text-display text-2xl font-bold text-black sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
