import { Trophy } from "lucide-react";

import { cn } from "@/lib/cn";

interface BrandProps {
  /**
   * - `full` — dashboard hero: stacked badge + large gradient title + subtitle.
   * - `compact` — header bar: small badge + single-line title.
   *
   * @default "full"
   */
  variant?: "full" | "compact";
  className?: string;
}

/**
 * Exa E-Sports brand lockup matching fixture.jpeg.
 *
 * The "WORLD CUP FEST" circular badge with a trophy icon sits above a large
 * display-font title rendered with an accent-to-gold gradient. The compact
 * variant collapses the lockup into a single row for the site header.
 */
export function Brand({ variant = "full", className }: BrandProps) {
  if (variant === "compact") {
    return (
      <div
        className={cn("flex items-center gap-2.5 select-none", className)}
        aria-label="Exa E-Sports — World Cup Fest"
      >
        <Badge size="sm" />
        <span className="text-display text-lg leading-none bg-clip-text text-transparent bg-gradient-to-r from-accent to-gold">
          Exa E-Sports
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn("flex flex-col items-center text-center select-none", className)}
      aria-label="Exa E-Sports — World Cup Fest"
    >
      <Badge size="lg" />
      <h1 className="text-display text-4xl sm:text-5xl md:text-6xl mt-4 bg-clip-text text-transparent bg-gradient-to-r from-accent via-accent to-gold drop-shadow-[0_2px_8px_rgba(0,168,255,0.35)]">
        Exa E-Sports
      </h1>
      <p className="mt-1.5 text-xs sm:text-sm uppercase tracking-[0.25em] text-muted font-heading">
        Powered by Exabyting
      </p>
    </div>
  );
}

/**
 * Circular "WORLD CUP FEST" badge with a trophy icon centered above the
 * curved text. Fixture.jpeg renders this as a ring with the trophy at top.
 */
function Badge({ size }: { size: "sm" | "lg" }) {
  const dimension = size === "lg" ? "h-20 w-20" : "h-9 w-9";
  const trophy = size === "lg" ? "h-7 w-7" : "h-4 w-4";
  const ring = size === "lg" ? "text-[0.6rem] tracking-[0.2em]" : "text-[0.5rem] tracking-[0.15em]";

  return (
    <div
      className={cn(
        "relative grid place-items-center rounded-full border-2 border-gold/70 bg-navy-900/70 shadow-gold",
        dimension,
      )}
    >
      <Trophy className={cn("text-gold", trophy)} strokeWidth={2} />
      {/* Curved ring label — approximated with a thin uppercase caption */}
      <span
        className={cn(
          "absolute inset-x-0 -bottom-4 text-gold/80 font-heading font-semibold uppercase",
          ring,
        )}
      >
        World Cup Fest
      </span>
    </div>
  );
}
