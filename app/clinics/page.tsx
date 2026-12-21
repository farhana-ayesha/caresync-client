import type { Metadata } from "next";
import { ClinicsDirectory } from "@/components/clinics/clinics-directory";

export const metadata: Metadata = {
  title: "Clinics & Diagnostic Centers",
  description:
    "Explore CareSync partner clinics and diagnostic centers across Bangladesh, see the departments they offer and find a verified doctor near you.",
};

export default function ClinicsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold text-primary">Clinics directory</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Partner clinics and diagnostic centers
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Every clinic listed here is home to at least one verified CareSync
          specialist. Search by name, area or department to find the right
          chamber near you.
        </p>
      </div>
      <ClinicsDirectory />
    </div>
  );
}
