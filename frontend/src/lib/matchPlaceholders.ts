import type { Match, MatchStage } from "@/api/types";

/**
 * Fill placeholder names for knockout matches whose players are not yet
 * determined (playerAName / playerBName null on the wire). Used on the
 * fixtures page so upcoming bracket slots don't render as empty.
 *
 *   SEMIFINAL   ->  QF1_WINNER vs QF2_WINNER (first semi by displayOrder)
 *                   QF3_WINNER vs QF4_WINNER (second semi)
 *   FINAL       ->  SMF1_WINNER vs SMF2_WINNER
 *   THIRD_PLACE ->  SMF1_RUNNER_UP vs SMF2_RUNNER_UP
 *
 * Needs the full match list so it can identify which semifinal is "first".
 * Stages other than the three above are returned unchanged, and rows that
 * already have both names are passed through untouched.
 */
export function withKnockoutPlaceholders(matches: Match[]): Match[] {
  const semiPosition = new Map<number, number>();
  matches
    .filter((m) => m.stage === "SEMIFINAL")
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .forEach((m, i) => semiPosition.set(m.id, i));

  return matches.map((m) => {
    if (m.playerAName && m.playerBName) return m;
    const slots = placeholderSlots(m.stage, semiPosition.get(m.id) ?? 0);
    if (!slots) return m;
    return {
      ...m,
      playerAName: m.playerAName ?? slots.a,
      playerBName: m.playerBName ?? slots.b,
    };
  });
}

function placeholderSlots(
  stage: MatchStage,
  semiPosition: number,
): { a: string; b: string } | null {
  switch (stage) {
    case "SEMIFINAL": {
      const base = semiPosition * 2 + 1; // 1 for the first semi, 3 for the second
      return { a: `QF${base}_WINNER`, b: `QF${base + 1}_WINNER` };
    }
    case "FINAL":
      return { a: "SMF1_WINNER", b: "SMF2_WINNER" };
    case "THIRD_PLACE":
      return { a: "SMF1_RUNNER_UP", b: "SMF2_RUNNER_UP" };
    default:
      return null;
  }
}
