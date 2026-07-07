import { Info, Users } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { GroupCard } from "@/components/GroupCard";
import { Loader } from "@/components/Loader";
import { SectionTitle } from "@/components/SectionTitle";
import { Stagger, StaggerItem } from "@/components/motion";
import { StandingsTable } from "@/components/StandingsTable";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { useAllStandings } from "@/api/hooks/useStandings";
import { useGroups } from "@/api/hooks/useGroups";
import type { GroupData, StandingRow } from "@/api/types";

const QUALIFYING_SPOTS = 2;

export default function Groups() {
  const groupsQuery = useGroups();
  const standingsQuery = useAllStandings();

  if (groupsQuery.isLoading || standingsQuery.isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Loader label="Loading groups…" />
      </div>
    );
  }

  if (groupsQuery.isError || standingsQuery.isError) {
    const message =
      (groupsQuery.error instanceof Error
        ? groupsQuery.error.message
        : undefined) ??
      (standingsQuery.error instanceof Error
        ? standingsQuery.error.message
        : undefined);
    return (
      <div className="container mx-auto px-4 py-8">
        <ErrorState
          message={message}
          onRetry={() => {
            void groupsQuery.refetch();
            void standingsQuery.refetch();
          }}
        />
      </div>
    );
  }

  const groups = groupsQuery.data ?? [];
  const standingsByGroup = standingsQuery.data ?? {};

  if (groups.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <EmptyState
          icon={Users}
          title="No groups yet"
          description="Groups will appear here once the admin creates them."
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-10 px-4 py-8">
      <section className="space-y-3">
        <SectionTitle
          kicker="Group Stage"
          title="Groups & Standings"
          description="Each group's table with qualification status. Top 2 advance to the knockout stage."
        />
        <QualifyingLegend />
      </section>

      <section className="space-y-4">
        <SectionTitle
          kicker="At a glance"
          title="Group snapshots"
          description="Quick view of who leads each group."
        />
        <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {groups.map((group) => (
            <StaggerItem key={group.id}>
              <GroupCard
                group={group}
                standings={standingsByGroup[group.id] ?? []}
                qualifyingSpots={QUALIFYING_SPOTS}
              />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="space-y-4">
        <SectionTitle
          kicker="Detail"
          title="Full standings"
          description="The complete table for every group."
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {groups.map((group) => (
            <GroupStandingsPanel
              key={group.id}
              group={group}
              rows={standingsByGroup[group.id] ?? []}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function QualifyingLegend() {
  return (
    <div className="flex items-start gap-2 rounded-md border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
      <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
      <p>
        The top <span className="font-medium text-gold">2 players</span> in
        each group (highlighted) advance to the knockout bracket.
      </p>
    </div>
  );
}

interface GroupStandingsPanelProps {
  group: GroupData;
  rows: StandingRow[];
}

function GroupStandingsPanel({ group, rows }: GroupStandingsPanelProps) {
  return (
    <Card>
      <CardHeader className="space-y-0 pb-3">
        <h3 className="text-display text-lg font-bold text-accent">
          {group.name}
        </h3>
      </CardHeader>
      <CardContent>
        {rows.length > 0 ? (
          <StandingsTable
            rows={rows}
            qualifyingSpots={QUALIFYING_SPOTS}
            compact
          />
        ) : (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No players in this group yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
