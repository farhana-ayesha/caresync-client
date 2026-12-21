"use client";

import { CalendarDays, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { RoleBadge } from "@/components/role-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export function PatientOverview() {
  const { user } = useAuth();
  if (!user) return null;

  const profileIncomplete = !user.phone || !user.bio;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <DashboardHeader
        eyebrow="Patient Dashboard"
        title={`Welcome back, ${user.name}`}
        description="Manage your appointments, payments and health records from one place."
        action={
          <Link
            href="/specialists"
            className={buttonVariants({ variant: "outline" })}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Find a Specialist
          </Link>
        }
      />

      {profileIncomplete ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Complete your profile
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Add your phone number and a short introduction so clinics can
                  reach you about your appointments.
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Update profile
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <section id="appointments" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-foreground">
            My Appointments
          </h2>
          <RoleBadge role="user" />
        </div>
        <EmptyState
          icon={CalendarDays}
          title="No appointments yet"
          description="When you book a consultation, your upcoming and past appointments will appear here with their status and consultation details."
          action={
            <Link href="/specialists" className={buttonVariants()}>
              Browse Specialists
            </Link>
          }
        />
      </section>
    </div>
  );
}
