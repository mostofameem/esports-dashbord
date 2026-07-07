import { AlertTriangle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  /** What went wrong — surface the server message when available. */
  message?: string;
  onRetry?: () => void;
  className?: string;
}

/** Error placeholder with optional retry CTA. */
export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-red-900/60 bg-red-950/30 px-6 py-12 text-center",
        className,
      )}
      role="alert"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-900/40 text-red-300">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-display text-lg font-semibold text-black">{title}</h3>
      {message ? (
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      ) : null}
      {onRetry ? (
        <Button onClick={onRetry} variant="outline" className="mt-5">
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
