"use client";

import {
  ChevronDown,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { RoleBadge } from "@/components/role-badge";
import { UserAvatar } from "@/components/user-avatar";
import { dashboardPathFor, dashboardShortcutFor } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface MenuItemProps {
  href: string;
  label: string;
  icon: LucideIcon;
  onNavigate: () => void;
}

function MenuItem({ href, label, icon: Icon, onNavigate }: MenuItemProps) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onNavigate}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      {label}
    </Link>
  );
}

/**
 * Authenticated navbar control: avatar, name, role badge and a dropdown with
 * dashboard, role shortcut, profile settings and logout.
 */
export function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const dashboardHref = dashboardPathFor(user.role);
  const shortcut = dashboardShortcutFor(user.role);

  const closeMenu = () => setOpen(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setOpen(false);
      router.push("/");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <UserAvatar name={user.name} imageUrl={user.profileImage} size="sm" />
        <span className="hidden items-center gap-2 sm:flex">
          <span className="max-w-28 truncate text-sm font-medium text-foreground">
            {user.name}
          </span>
          <RoleBadge role={user.role} />
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={closeMenu}
            aria-hidden="true"
          />
          <div
            role="menu"
            aria-label="Account menu"
            className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-border bg-card p-1.5 shadow-lg"
          >
            <div className="border-b border-border px-3 py-2.5 sm:hidden">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <MenuItem
              href={dashboardHref}
              label="Dashboard"
              icon={LayoutDashboard}
              onNavigate={closeMenu}
            />
            {shortcut ? (
              <MenuItem
                href={shortcut.href}
                label={shortcut.label}
                icon={LayoutDashboard}
                onNavigate={closeMenu}
              />
            ) : null}
            <MenuItem
              href="/profile"
              label="Profile Settings"
              icon={Settings}
              onNavigate={closeMenu}
            />
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {loggingOut ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
