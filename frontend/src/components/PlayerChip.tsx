import { Link } from "react-router-dom";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface PlayerChipProps {
  playerId: number;
  name: string;
  avatarUrl?: string | null;
  /** Optional secondary line (e.g. group name, "5 goals"). */
  subtitle?: string;
  /** Render as plain text (no link) — useful inside other links. */
  plain?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/** Compact player row: avatar + name + optional subtitle. */
export function PlayerChip({
  playerId,
  name,
  avatarUrl,
  subtitle,
  plain = false,
  size = "md",
  className,
}: PlayerChipProps) {
  const dim = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const initial = name.charAt(0).toUpperCase() || "?";

  const inner = (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 rounded-md text-left",
        !plain && "transition-colors",
        size === "sm" ? "text-sm" : "text-base",
        className,
      )}
    >
      <Avatar className={dim}>
        {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
        <AvatarFallback>{initial}</AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className="block truncate font-medium text-black">{name}</span>
        {subtitle ? (
          <span className="block truncate text-xs text-muted-foreground">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );

  if (plain) {
    return inner;
  }
  return (
    <Link
      to={`/players/${playerId}`}
      className="inline-flex rounded-md hover:bg-navy-800/60"
    >
      {inner}
    </Link>
  );
}
