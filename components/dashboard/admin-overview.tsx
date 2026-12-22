"use client";

import { ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { AdminAnalyticsSection } from "@/components/dashboard/admin/admin-analytics";
import { DoctorVerification } from "@/components/dashboard/admin/doctor-verification";
import { TransactionAudit } from "@/components/dashboard/admin/transaction-audit";
import { UserManagement } from "@/components/dashboard/admin/user-management";
import { RoleBadge } from "@/components/role-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SECTION_LINKS = [
  { href: "#analytics", label: "Platform overview" },
  { href: "#verification", label: "Verification queue" },
  { href: "#users", label: "User management" },
  { href: "#audit", label: "Transaction audit" },
];

export function AdminOverview() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <DashboardHeader
        eyebrow="Admin Dashboard"
        title={`Welcome, ${user.name}`}
        description="Oversee doctor verification, platform users, bookings, transactions and audit logs."
        action={
          <Link
            href="/profile"
            className={buttonVariants({ variant: "outline" })}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Profile Settings
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <div className="mb-1 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>Administrator account</CardTitle>
              <CardDescription>
                Signed in as {user.email}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role="admin" />
            {user.isComplianceAdmin ? (
              <span className="text-xs text-muted-foreground">
                Compliance administrator
              </span>
            ) : null}
          </div>
          <p>
            Administrators do not have routine access to clinical records.
            Verification, user management, transaction audit and exceptional
            clinical-access controls are available from the admin tools below.
          </p>
          <nav
            aria-label="Admin dashboard sections"
            className="flex flex-wrap gap-2"
          >
            {SECTION_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </CardContent>
      </Card>

      <AdminAnalyticsSection />
      <DoctorVerification />
      <UserManagement />
      <TransactionAudit />
    </div>
  );
}
