import { Link } from "react-router-dom";
import {
  Calendar,
  Gamepad2,
  Settings,
  Trophy,
  Users,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { SectionTitle } from "@/components/SectionTitle";
import { useDashboard } from "@/api/hooks/useTournament";

const TILES = [
  { to: "/admin/players", label: "Players", icon: Users, description: "Manage the roster" },
  { to: "/admin/groups", label: "Groups", icon: Gamepad2, description: "Create and assign groups" },
  { to: "/admin/fixtures", label: "Fixtures", icon: Calendar, description: "Generate and schedule" },
  { to: "/admin/results", label: "Results", icon: Trophy, description: "Enter match results" },
  { to: "/admin/knockout", label: "Knockout", icon: Trophy, description: "Generate the bracket" },
  { to: "/admin/settings", label: "Settings", icon: Settings, description: "Tournament controls" },
] as const;

export default function AdminOverview() {
  const { data } = useDashboard();

  return (
    <div className="space-y-6">
      <SectionTitle
        kicker="Admin"
        title="Overview"
        description={
          data
            ? `${data.tournamentName} — ${data.currentStage.replace("_", " ").toLowerCase()}`
            : "Manage the tournament from this panel."
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile) => (
          <Link key={tile.to} to={tile.to}>
            <Card className="h-full transition-all hover:border-accent/60 hover:shadow-lg hover:shadow-accent/10">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-md bg-accent/15 text-accent">
                  <tile.icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <p className="text-display text-base font-semibold text-black">
                    {tile.label}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {tile.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
