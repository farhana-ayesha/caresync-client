"use client";

import { ClipboardList, UserRound } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { OperatorProfileSection } from "@/components/dashboard/operator/doctor-profile-setup";
import { OperatorAnalyticsSection } from "@/components/dashboard/operator/operator-analytics";
import { PatientQueue } from "@/components/dashboard/operator/patient-queue";
import { SlotManager } from "@/components/dashboard/operator/slot-manager";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function OperatorOverview() {
  const { user } = useAuth();
  if (!user) return null;

  const profileIncomplete = !user.phone || !user.bio;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <DashboardHeader
        eyebrow="Operator Dashboard"
        title={`Welcome, ${user.name}`}
        description="Manage your practice profile, consultation schedule and patient queue."
        action={
          <Link
            href="/profile"
            className={buttonVariants({ variant: "outline" })}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Edit Profile
          </Link>
        }
      />

      {profileIncomplete ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Complete your profile
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Add your phone number and professional introduction so
                  patients know who they are booking.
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

      <OperatorProfileSection />
      <OperatorAnalyticsSection />
      <SlotManager />
      <PatientQueue />
    </div>
  );
}
