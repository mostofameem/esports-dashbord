import { useState } from "react";
import { Calendar } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Loader } from "@/components/Loader";
import { MatchCard } from "@/components/MatchCard";
import { SectionTitle } from "@/components/SectionTitle";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useMatches } from "@/api/hooks/useMatches";
import type { Match, MatchStage } from "@/api/types";
import { withKnockoutPlaceholders } from "@/lib/matchPlaceholders";
import { chunkBy } from "@/lib/utils";

const STAGE_FILTERS: { value: MatchStage | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "GROUP", label: "Group" },
  { value: "QUARTERFINAL", label: "QF" },
  { value: "SEMIFINAL", label: "SF" },
  { value: "THIRD_PLACE", label: "3rd" },
  { value: "FINAL", label: "Final" },
];

export default function Fixtures() {
  const [stage, setStage] = useState<MatchStage | "ALL">("ALL");

  // Always fetch the unfiltered list so match numbers stay stable across
  // stage tabs — the visible position of "match #5" shouldn't change just
  // because the user filtered to knockout. The server returns matches
  // sorted by displayOrder, so the array index IS the match number.
  const { data, isLoading, isError, error, refetch } = useMatches();

  // Fill TBD slots in knockout matches (semi/final/3rd) with descriptive
  // placeholders like "QF1_WINNER" before rendering, so the cards don't
  // show empty names. Done on the full list so semifinal ordering by
  // displayOrder is preserved across stage filters.
  const enriched = data ? withKnockoutPlaceholders(data) : [];

  // Build a lookup of id -> 1-indexed match number, then filter for display.
  const numberById = new Map<number, number>();
  for (let i = 0; i < enriched.length; i++) {
    numberById.set(enriched[i].id, i + 1);
  }
  const visible: Match[] = stage === "ALL"
    ? enriched
    : enriched.filter((m) => m.stage === stage);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading fixtures…" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-8 px-4 py-8">
      <section className="space-y-3">
        <SectionTitle
          kicker="Schedule"
          title="Fixtures"
          description="Every match in the tournament, in match-number order."
        />
        <Tabs value={stage} onValueChange={(v) => setStage(v as MatchStage | "ALL")}>
          <TabsList>
            {STAGE_FILTERS.map((s) => (
              <TabsTrigger key={s.value} value={s.value}>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </section>

      {visible.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No fixtures yet"
          description="Matches will appear here once the admin generates or schedules them."
        />
      ) : (
        <div className="space-y-5">
          {chunkBy(visible, 4).map((chunk, ci) => (
            <div
              key={ci}
              className="overflow-hidden rounded-xl border border-navy-700/70 bg-navy-900/30 p-3 sm:p-4"
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-accent">
                  Day {ci + 1}
                </span>
                <div className="h-px flex-1 bg-navy-800" />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {chunk.map((m) => (
                  <MatchCard
                    key={m.id}
                    match={m}
                    matchNumber={numberById.get(m.id)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
