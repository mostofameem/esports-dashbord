import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface LoaderProps {
  /** Optional label below the spinner. */
  label?: string;
  className?: string;
}

/** Centered spinner with optional caption. Used for full-page loads. */
export function Loader({ label, className }: LoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-accent" />
      {label ? <p className="text-sm">{label}</p> : null}
      <span className="sr-only">Loading</span>
    </div>
  );
}
