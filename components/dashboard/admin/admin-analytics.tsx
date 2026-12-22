"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  Stethoscope,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { adminApi } from "@/lib/admin-api";
import { formatCount, formatCurrency, formatMonthLabel } from "@/lib/format";
import type { AdminOverview } from "@/types/admin";

const STAT_SKELETON_KEYS = ["one", "two", "three", "four"];

function AnalyticsContent({ overview }: { overview: AdminOverview }) {
  const { users, doctors, appointments } = overview;

  const stats = [
    {
      label: "Platform revenue",
      value: formatCurrency(overview.totalRevenue),
      hint: `${formatCount(overview.paidPayments)} paid ${overview.paidPayments === 1 ? "payment" : "payments"} · paid, non-cancelled consultations`,
      icon: Wallet,
    },
    {
      label: "Appointments",
      value: formatCount(appointments.total),
      hint: `${formatCount(appointments.active)} active · ${formatCount(appointments.completed)} completed · ${formatCount(appointments.cancelled)} cancelled`,
      icon: CalendarDays,
    },
    {
      label: "User accounts",
      value: formatCount(users.total),
      hint: `${formatCount(users.patients)} patients · ${formatCount(users.operators)} operators · ${formatCount(users.admins)} admins${users.suspended > 0 ? ` · ${formatCount(users.suspended)} suspended` : ""}`,
      icon: Users,
    },
    {
      label: "Doctor profiles",
      value: formatCount(doctors.total),
      hint: `${formatCount(doctors.approved)} approved · ${formatCount(doctors.pending)} pending · ${formatCount(doctors.rejected)} rejected · ${formatCount(doctors.incomplete)} incomplete${doctors.suspended > 0 ? ` · ${formatCount(doctors.suspended)} suspended` : ""}`,
      icon: Stethoscope,
    },
  ];

  const monthlyRevenue = [...overview.monthlyRevenue].reverse();

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {stat.label}
                </p>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <stat.icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Monthly revenue
              </h3>
              <p className="text-xs text-muted-foreground">
                Paid, non-cancelled consultations (Bangladesh time)
              </p>
            </div>

            {monthlyRevenue.length === 0 ? (
              <EmptyState
                className="mt-4 border-0 bg-muted/30 py-8"
                icon={TrendingUp}
                title="No revenue history yet"
                description="Monthly totals appear here after patients pay for consultations across the platform."
              />
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[320px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                      <th scope="col" className="py-2 pr-4 font-medium">
                        Month
                      </th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Paid visits
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        Revenue
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRevenue.map((month) => (
                      <tr
                        key={month.month}
                        className="border-b border-border last:border-0"
                      >
                        <th
                          scope="row"
                          className="py-2.5 pr-4 font-medium text-foreground"
                        >
                          {formatMonthLabel(month.month)}
                        </th>
                        <td className="py-2.5 pr-4 text-right text-muted-foreground">
                          {formatCount(month.appointments)}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-foreground">
                          {formatCurrency(month.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Top specialties
              </h3>
              <p className="text-xs text-muted-foreground">
                Ranked by booking volume
              </p>
            </div>

            {overview.topSpecialties.length === 0 ? (
              <EmptyState
                className="mt-4 border-0 bg-muted/30 py-8"
                icon={Stethoscope}
                title="No specialties to rank yet"
                description="Once doctor profiles and appointments exist, the busiest departments will be listed here."
              />
            ) : (
              <ol className="mt-4 divide-y divide-border">
                {overview.topSpecialties.map((specialty, index) => (
                  <li
                    key={specialty.departmentId}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/specialists?department=${encodeURIComponent(specialty.slug)}`}
                          className="text-sm font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                        >
                          {specialty.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {formatCount(specialty.approvedDoctors)} live of{" "}
                          {formatCount(specialty.doctors)}{" "}
                          {specialty.doctors === 1 ? "doctor" : "doctors"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-5 pl-10 text-sm sm:pl-0 sm:text-right">
                      <div>
                        <p className="text-xs text-muted-foreground">Bookings</p>
                        <p className="font-semibold text-foreground">
                          {formatCount(specialty.appointments)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Revenue</p>
                        <p className="font-semibold text-foreground">
                          {formatCurrency(specialty.revenue)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Platform-wide analytics at the top of the admin dashboard. */
export function AdminAnalyticsSection() {
  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: adminApi.overview,
  });

  return (
    <section id="analytics" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Platform Overview
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Live totals for users, doctor verification, appointments and revenue
          across CareSync.
        </p>
      </div>

      {overviewQuery.isPending ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          role="status"
          aria-label="Loading platform overview"
        >
          {STAT_SKELETON_KEYS.map((key) => (
            <Card key={key} aria-hidden="true">
              <CardContent className="space-y-3 p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : overviewQuery.isError ? (
        <ErrorState
          title="Could not load the platform overview"
          message={overviewQuery.error.message}
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <AnalyticsContent overview={overviewQuery.data} />
      )}
    </section>
  );
}
