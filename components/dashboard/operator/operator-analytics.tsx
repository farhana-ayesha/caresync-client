"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CircleCheck,
  Star,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { analyticsApi } from "@/lib/analytics-api";
import {
  formatCount,
  formatCurrency,
  formatMonthLabel,
  formatRating,
} from "@/lib/format";
import type { OperatorAnalytics } from "@/types/analytics";

const STAT_SKELETON_KEYS = ["one", "two", "three", "four"];

function AnalyticsContent({ analytics }: { analytics: OperatorAnalytics }) {
  const stats = [
    {
      label: "Total earnings",
      value: formatCurrency(analytics.totalRevenue),
      hint: "Paid consultations only",
      icon: Wallet,
    },
    {
      label: "Total appointments",
      value: formatCount(analytics.totalAppointments),
      hint: `${analytics.completedAppointments} completed · ${analytics.cancelledAppointments} cancelled`,
      icon: CalendarDays,
    },
    {
      label: "Completed visits",
      value: formatCount(analytics.completedAppointments),
      hint: "Consultations marked completed",
      icon: CircleCheck,
    },
    {
      label: "Patient rating",
      value: formatRating(analytics.averageRating, analytics.ratingCount),
      hint:
        analytics.ratingCount > 0
          ? `${analytics.ratingCount} patient ${analytics.ratingCount === 1 ? "review" : "reviews"}`
          : "No patient reviews yet",
      icon: Star,
    },
  ];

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

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              Monthly appointment volume
            </h3>
            <p className="text-xs text-muted-foreground">
              Based on consultation dates (Bangladesh time)
            </p>
          </div>

          {analytics.monthlyVolume.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 bg-muted/30 py-8"
              icon={CalendarDays}
              title="No appointment history yet"
              description="Once patients book and pay for your consultation slots, monthly totals will appear here."
            />
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">
                      Month
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Appointments
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Completed
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Cancelled
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...analytics.monthlyVolume].reverse().map((month) => (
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
                      <td className="py-2.5 pr-4 text-right text-foreground">
                        {formatCount(month.appointments)}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-muted-foreground">
                        {formatCount(month.completed)}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-muted-foreground">
                        {formatCount(month.cancelled)}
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
    </div>
  );
}

/** Operator earnings, appointment volume and patient rating summary. */
export function OperatorAnalyticsSection() {
  const analyticsQuery = useQuery({
    queryKey: ["operator", "analytics"],
    queryFn: analyticsApi.operator,
  });

  const missingProfile =
    analyticsQuery.isError &&
    analyticsQuery.error instanceof ApiError &&
    analyticsQuery.error.code === "DOCTOR_PROFILE_NOT_FOUND";

  return (
    <section id="analytics" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Analytics &amp; Earnings
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Live totals from your consultations, monthly appointment volume and
          patient feedback scores.
        </p>
      </div>

      {analyticsQuery.isPending ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          role="status"
          aria-label="Loading analytics"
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
      ) : missingProfile ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Set up your doctor profile to unlock analytics
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Your earnings, appointment volume and patient ratings appear
                  here once your doctor profile exists.
                </p>
              </div>
            </div>
            <a
              href="#profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Set up profile
            </a>
          </CardContent>
        </Card>
      ) : analyticsQuery.isError ? (
        <ErrorState
          title="Could not load your analytics"
          message={analyticsQuery.error.message}
          onRetry={() => void analyticsQuery.refetch()}
        />
      ) : (
        <AnalyticsContent analytics={analyticsQuery.data} />
      )}
    </section>
  );
}
