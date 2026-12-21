"use client";

import { useQuery } from "@tanstack/react-query";
import { Building, MapPin, Star, Stethoscope } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { TestimonialSlider } from "@/components/home/testimonial-slider";
import { catalogApi } from "@/lib/catalog-api";
import { formatCount } from "@/lib/format";

interface Metric {
  icon: LucideIcon;
  value: string;
  label: string;
  hint: string;
}

/** Trust metrics (derived from real database records) plus the feedback slider. */
export function TrustSection() {
  const statsQuery = useQuery({
    queryKey: ["stats"],
    queryFn: catalogApi.stats,
  });
  const stats = statsQuery.data;

  const metrics: Metric[] = [
    {
      icon: Stethoscope,
      value: stats ? formatCount(stats.doctors) : "—",
      label: "Verified specialists",
      hint: "Licenses checked by our admin team",
    },
    {
      icon: Building,
      value: stats ? formatCount(stats.clinics) : "—",
      label: "Partner clinics",
      hint: "Chambers across Bangladesh",
    },
    {
      icon: MapPin,
      value: stats ? formatCount(stats.cities) : "—",
      label: "Cities covered",
      hint: "In-person and online consultations",
    },
    {
      icon: Star,
      value:
        stats && stats.totalReviews > 0
          ? `${stats.averageRating.toFixed(1)}/5`
          : "New",
      label: "Average patient rating",
      hint: stats
        ? `From ${formatCount(stats.totalReviews)} patient reviews`
        : "From verified patient reviews",
    },
  ];

  return (
    <section className="border-y border-border bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/10">
                <metric.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <dd className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {metric.value}
                </dd>
                <dt className="mt-0.5 text-sm font-medium">{metric.label}</dt>
                <p className="mt-0.5 text-xs text-primary-foreground/75">
                  {metric.hint}
                </p>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Patient feedback slider shown below the metrics banner. */
export function PatientFeedback() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold text-primary">Patient feedback</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Trusted by patients across Bangladesh
        </h2>
        <p className="mt-3 text-muted-foreground">
          Real stories from people who found the right specialist and booked
          care through CareSync.
        </p>
      </div>
      <div className="mt-10">
        <TestimonialSlider />
      </div>
    </section>
  );
}
