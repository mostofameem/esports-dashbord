import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS class names conditionally, resolving conflicts.
 *
 * Combines `clsx` (conditional class joining) with `tailwind-merge`
 * (dedupes conflicting Tailwind utility classes so the last one wins).
 *
 * @example
 *   cn("px-2", condition && "px-4"); // -> "px-4" when condition is truthy
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Split an array into consecutive chunks of the given size. The final chunk
 * may be smaller if the input isn't evenly divisible.
 *
 * @example
 *   chunkBy([1, 2, 3, 4, 5], 2); // -> [[1, 2], [3, 4], [5]]
 */
export function chunkBy<T>(items: T[], size: number): T[][] {
  if (size <= 0) throw new Error(`chunkBy: size must be positive, got ${size}`);
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/**
 * Convert an absolute Date into a Date that, when formatted using local-TZ
 * helpers (date-fns format/isToday/isTomorrow, native toLocaleString, etc.),
 * shows the UTC wall-clock time instead of the viewer's local time.
 *
 * Use this when the backend stores instants in UTC and you want the UI to
 * show the UTC time as-is rather than converting to the viewer's TZ.
 */
export function toUtcWallClock(date: Date): Date {
  return new Date(date.getTime() + date.getTimezoneOffset() * 60000);
}
