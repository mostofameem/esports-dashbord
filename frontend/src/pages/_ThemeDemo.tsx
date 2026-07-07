import { Trophy, Gamepad2, Calendar, BarChart3 } from "lucide-react";

import { Brand } from "@/components/Brand";

/**
 * Theme demo page — temporary route `/theme-demo`.
 *
 * Showcases the dark FIFA World Cup-style aesthetic: spotlight background,
 * Brand lockups (both variants), card surface, status badges, and the
 * display/heading/body typography. Removed in a later task once the real
 * dashboard (task 4.1) is the canonical showcase.
 */
export default function ThemeDemo() {
  return (
    <div className="min-h-screen">
      <div className="container py-10 sm:py-16 space-y-12">
        {/* Spotlight + hero brand */}
        <section className="flex flex-col items-center">
          <Brand variant="full" />
        </section>

        {/* Compact brand (header lockup) */}
        <section className="card-surface p-4 flex items-center justify-between">
          <Brand variant="compact" />
          <span className="text-xs text-muted font-heading uppercase tracking-wider hidden sm:block">
            Header lockup
          </span>
        </section>

        {/* Typography */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="card-surface p-6">
            <p className="text-stage-header text-accent text-sm">Display & Headings</p>
            <h2 className="text-display text-3xl mt-2">Quarterfinals</h2>
            <h3 className="font-heading uppercase tracking-wide text-lg text-black/90 mt-1">
              Group Stage Fixtures
            </h3>
            <p className="font-body text-black/70 mt-3">
              Body copy uses Inter. The quick brown fox jumps over the lazy dog
              while the stadium lights pour down on the pitch.
            </p>
          </div>

          <div className="card-surface p-6">
            <p className="text-stage-header text-accent text-sm">Status Badges</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge className="status-safe">Safe</Badge>
              <Badge className="status-in-race">In Race</Badge>
              <Badge className="status-eliminated">Eliminated</Badge>
              <Badge className="status-upcoming">Upcoming</Badge>
              <Badge className="status-live">Live</Badge>
              <Badge className="status-completed">Completed</Badge>
            </div>
          </div>
        </section>

        {/* Stat tiles */}
        <section>
          <h3 className="text-stage-header text-black/90 text-xl mb-4">Quick Stats</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat icon={Gamepad2} label="Players" value="20" />
            <Stat icon={BarChart3} label="Matches Played" value="14" />
            <Stat icon={Calendar} label="Total Goals" value="48" />
            <Stat icon={Trophy} label="Top Scorer" value="Mostofa" />
          </div>
        </section>

        {/* Sample fixture / group card */}
        <section>
          <h3 className="text-stage-header text-black/90 text-xl mb-4">Sample Cards</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card-surface p-5">
              <p className="font-heading uppercase tracking-wide text-accent text-sm">
                Group A
              </p>
              <ul className="mt-3 space-y-1.5 font-body">
                <li className="flex justify-between"><span>Mostofa</span><span className="text-muted">9 pts</span></li>
                <li className="flex justify-between"><span>Suman</span><span className="text-muted">6 pts</span></li>
                <li className="flex justify-between"><span>Rifat</span><span className="text-muted">3 pts</span></li>
                <li className="flex justify-between"><span>Mukitul</span><span className="text-muted">0 pts</span></li>
              </ul>
            </div>

            <div className="card-surface p-5">
              <p className="font-heading uppercase tracking-wide text-accent text-sm">
                Next Match
              </p>
              <div className="mt-3 flex items-center justify-between">
                <span className="font-display uppercase tracking-wide text-lg">Mostofa</span>
                <span className="text-muted font-heading">vs</span>
                <span className="font-display uppercase tracking-wide text-lg">Suman</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="status-upcoming px-2 py-0.5 rounded text-xs">Upcoming</span>
                <span className="text-muted text-sm">Thu, July 9 · 6:00 PM</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-heading uppercase tracking-wide " +
        (className ?? "")
      }
    >
      {children}
    </span>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="card-surface p-4">
      <div className="flex items-center gap-2 text-accent">
        <Icon className="h-4 w-4" />
        <span className="text-xs font-heading uppercase tracking-wider text-muted">
          {label}
        </span>
      </div>
      <p className="mt-1.5 font-display text-2xl font-bold tracking-wide">{value}</p>
    </div>
  );
}
