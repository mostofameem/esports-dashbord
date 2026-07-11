import { Link, useNavigate } from "react-router-dom";
import { LogOut, Settings, Shield, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

/**
 * Header affordance for an authenticated admin.
 *
 * <p>When the visitor is signed in, renders a dropdown with their username,
 * links to the admin section, and a sign-out action. When signed out, renders
 * a "Login" button pointing at {@code /login}.
 */
export function UserMenu({ triggerClassName }: { triggerClassName?: string } = {}) {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return (
      <Button asChild variant="outline" size="sm">
        <Link to="/login">
          <Shield className="h-4 w-4" />
          <span className="hidden sm:inline">Admin Login</span>
        </Link>
      </Button>
    );
  }

  const username = user?.username ?? "admin";
  const initial = username.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-9 items-center gap-2 rounded-md border border-navy-700 bg-navy-800 px-2",
            "text-sm text-black hover:bg-navy-700 transition-colors",
            triggerClassName,
          )}
          aria-label="Open user menu"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-accent">
            {initial}
          </span>
          <span className="hidden sm:inline">{username}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48 border-navy-700 bg-navy-900 text-black"
      >
        <DropdownMenuLabel className="text-xs uppercase tracking-wider text-muted-foreground">
          Signed in as
        </DropdownMenuLabel>
        <DropdownMenuLabel className="font-normal text-black">
          {username}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-navy-700" />
        <DropdownMenuItem asChild>
          <Link to="/admin" className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            Admin Panel
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/admin/players" className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            Manage Players
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-navy-700" />
        <DropdownMenuItem
          onSelect={() => {
            logout();
            navigate("/");
          }}
          className="cursor-pointer text-red-400 focus:text-red-300"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
