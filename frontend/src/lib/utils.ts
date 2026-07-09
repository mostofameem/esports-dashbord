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
 * Asia/Dhaka offset in minutes. Dhaka has never observed DST, so a fixed +6
 * is correct indefinitely — no need to pull in a full timezone library.
 */
const BD_OFFSET_MIN = 6 * 60;

/**
 * Shift a UTC instant so that local-TZ formatters (date-fns format/isToday/
 * isTomorrow, native toLocaleString, …) render the Asia/Dhaka wall-clock
 * instead of the viewer's device time. The backend stores `Instant` in UTC;
 * this is the single source of truth for "show me Dhaka time" in the UI.
 */
export function toBdWallClock(date: Date): Date {
  return new Date(
    date.getTime() + (BD_OFFSET_MIN + date.getTimezoneOffset()) * 60000,
  );
}

/**
 * Parse a naive datetime-local string ("yyyy-MM-dd'T'HH:mm") as Asia/Dhaka
 * wall-clock and return the corresponding UTC instant. Anchoring the string
 * with an explicit "+06:00" offset makes `new Date(...)` interpret it the same
 * way regardless of the admin's device TZ — admin input is no longer tied to
 * the admin's browser timezone.
 */
export function parseBdLocalToUtc(naiveLocal: string): Date {
  return new Date(`${naiveLocal}:00+06:00`);
}
