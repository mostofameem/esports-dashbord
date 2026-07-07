/**
 * Slide-down mobile navigation drawer. Renders a hamburger button + a panel
 * that animates open/closed via Framer Motion. Used by MainLayout and
 * AdminLayout on small screens.
 */
import { useState, type ComponentType } from "react";
import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
}

interface MobileNavProps {
  items: readonly NavItem[];
  /** Color accent for the active link. */
  accent?: "accent" | "gold";
}

export function MobileNav({ items, accent = "accent" }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  const activeClass =
    accent === "gold"
      ? "bg-gold/15 text-gold"
      : "bg-accent/15 text-accent";

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="mobile-nav-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="absolute inset-x-0 top-full overflow-hidden border-t border-navy-800 bg-navy-950 shadow-lg md:hidden"
          >
            <nav className="container mx-auto flex flex-col gap-1 px-4 py-3">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? activeClass
                        : "text-muted-foreground hover:bg-navy-800 hover:text-black",
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
