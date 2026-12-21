"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { dashboardPathFor } from "@/lib/auth";
import type { Role } from "@/types/api";

interface RequireAuthProps {
  /** When set, users with a different role are sent to their own dashboard. */
  role?: Role;
  children: ReactNode;
}

/**
 * Client-side guard for private pages. It improves the experience by
 * redirecting early, but real protection always comes from the backend
 * (which checks the session cookie and role on every API request).
 */
export function RequireAuth({ role, children }: RequireAuthProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (role && user.role !== role) {
      router.replace(dashboardPathFor(user.role));
    }
  }, [isLoading, user, role, router]);

  const allowed = Boolean(user && (!role || user.role === role));

  if (isLoading || !allowed) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center text-sm text-muted-foreground">
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
        <p>
          {isLoading ? "Checking your session..." : "Redirecting..."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
