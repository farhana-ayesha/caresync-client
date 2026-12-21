import type { Metadata } from "next";
import { Suspense } from "react";
import { DoctorGridSkeleton } from "@/components/catalog/doctor-card-skeleton";
import { SpecialistsCatalog } from "@/components/catalog/specialists-catalog";

export const metadata: Metadata = {
  title: "Find Specialists",
  description:
    "Browse verified doctors on CareSync. Filter by department, city and consultation fee, compare experience and ratings, and book an available slot.",
};

export default function SpecialistsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold text-primary">Find Specialists</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Browse verified doctors across Bangladesh
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Search by specialty, doctor, clinic or city, narrow results by
          department and consultation fee, and open any profile to book an
          available slot.
        </p>
      </div>
      <Suspense fallback={<DoctorGridSkeleton count={6} />}>
        <SpecialistsCatalog />
      </Suspense>
    </div>
  );
}
