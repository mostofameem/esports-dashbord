import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import {
  Calendar,
  Gamepad2,
  LayoutDashboard,
  Settings,
  Trophy,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/auth/UserMenu";
import { PageTransition } from "@/components/motion";
import { MobileNav } from "@/components/layout/MobileNav";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/players", label: "Players", icon: Users, end: false },
  { to: "/admin/groups", label: "Groups", icon: Gamepad2, end: false },
  { to: "/admin/fixtures", label: "Fixtures", icon: Calendar, end: false },
  { to: "/admin/results", label: "Results", icon: Trophy, end: false },
  { to: "/admin/knockout", label: "Knockout", icon: Trophy, end: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, end: false },
] as const;

export function AdminLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <TopBar />
        <main className="flex-1 bg-navy-950/40 px-4 py-6 md:px-8">
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="hidden w-60 flex-shrink-0 border-b border-navy-700 bg-navy-950 md:border-b-0 md:border-r md:min-h-screen md:flex md:flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-navy-800 px-5">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gold/20 text-gold">
            <Settings className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-display text-[10px] uppercase tracking-[0.25em] text-gold">
              Admin
            </span>
            <span className="text-display text-sm text-black">Exa E-Sports</span>
          </div>
        </Link>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {ADMIN_NAV.map((item) => (
          <AdminNavItem key={item.to} {...item} />
        ))}
      </nav>
      <div className="border-t border-navy-800 p-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground"
        >
          <Link to="/">
            <LayoutDashboard className="h-4 w-4" />
            Back to site
          </Link>
        </Button>
      </div>
    </aside>
  );
}

interface AdminNavItemProps {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

function AdminNavItem({ to, label, icon: Icon, end }: AdminNavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-accent/15 text-accent"
            : "text-muted-foreground hover:bg-navy-800 hover:text-black",
        )
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-navy-700 bg-navy-950/90 px-4 backdrop-blur-md md:px-8">
      <div className="md:hidden">
        <span className="text-display text-sm font-bold uppercase tracking-widest text-gold">
          Admin
        </span>
      </div>
      <div className="hidden md:block">
        <p className="text-sm text-muted-foreground">
          Manage the tournament from this panel.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <UserMenu />
        {/* MobileNav hamburger shows below md */}
        <MobileNav items={ADMIN_NAV} accent="gold" />
      </div>
    </header>
  );
}
