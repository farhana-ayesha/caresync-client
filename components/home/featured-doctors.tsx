"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Stethoscope } from "lucide-react";
import Link from "next/link";
import { DoctorCard } from "@/components/catalog/doctor-card";
import { DoctorGridSkeleton } from "@/components/catalog/doctor-card-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { catalogApi } from "@/lib/catalog-api";

/** Home page section: top-rated verified doctors loaded from the live API. */
export function FeaturedDoctors() {
  const doctorsQuery = useQuery({
    queryKey: ["doctors", "featured"],
    queryFn: () => catalogApi.doctors({ sort: "rating", limit: 4, page: 1 }),
  });

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Featured specialists</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Top-rated verified doctors
          </h2>
          <p className="mt-3 text-muted-foreground">
            Meet some of the highest-rated specialists on CareSync, chosen by
            patient reviews and verified by our admin team.
          </p>
        </div>
        <Link
          href="/specialists"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View all specialists
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-10">
        {doctorsQuery.isPending ? (
          <DoctorGridSkeleton count={4} />
        ) : doctorsQuery.isError ? (
          <ErrorState
            title="Could not load specialists"
            message={doctorsQuery.error.message}
            onRetry={() => void doctorsQuery.refetch()}
          />
        ) : doctorsQuery.data.doctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No verified specialists yet"
            description="Our admin team is reviewing doctor applications. Verified specialists will appear here as soon as they are approved."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {doctorsQuery.data.doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
