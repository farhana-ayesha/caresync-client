"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth-provider";
import { dashboardPathFor } from "@/lib/auth";

/** Sends /dashboard visitors to the dashboard that matches their role. */
export function DashboardRedirect() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    router.replace(user ? dashboardPathFor(user.role) : "/login");
  }, [isLoading, user, router]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <LoaderCircle className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
      <p>Opening your dashboard...</p>
    </div>
  );
}
