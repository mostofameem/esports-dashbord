import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import {
  Calendar,
  Gamepad2,
  Goal,
  LayoutDashboard,
  Trophy,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { UserMenu } from "@/components/auth/UserMenu";
import { PageTransition } from "@/components/motion";
import { MobileNav } from "@/components/layout/MobileNav";

/**
 * Public site chrome: header (logo + nav + login), routed page Outlet,
 * and footer. Used by all non-admin routes via AppRouter.
 */
export function MainLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/groups", label: "Groups", icon: Users },
  { to: "/fixtures", label: "Fixtures", icon: Calendar },
  { to: "/knockout", label: "Knockout", icon: Trophy },
  { to: "/scorers", label: "Top Scorers", icon: Goal },
  { to: "/players", label: "Players", icon: Gamepad2 },
] as const;

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-700 bg-navy-950/90 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/20 text-accent">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div className="hidden flex-col leading-none sm:flex">
            <span className="text-display text-xs text-gold">
              WORLD CUP FEST
            </span>
            <span className="text-display text-lg text-black">EXA E-SPORTS</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <UserMenu />
          <MobileNav items={NAV_ITEMS} />
        </div>
      </div>
    </header>
  );
}

interface NavItemProps {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

function NavItem({ to, label, icon: Icon, end }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
          isActive
            ? "bg-accent/15 text-accent"
            : "text-muted-foreground hover:bg-navy-800 hover:text-black",
        )
      }
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </NavLink>
  );
}

function Footer() {
  return (
    <footer className="border-t border-navy-700 bg-navy-950">
      <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
        <p>
          &copy; {new Date().getFullYear()} Exa E-Sports. All rights reserved.
        </p>
        <p className="text-xs">
          Powered by{" "}
          <span className="font-semibold text-accent">Exabyting</span>
        </p>
      </div>
    </footer>
  );
}
