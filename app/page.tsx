import type { Metadata } from "next";
import { CtaSection } from "@/components/home/cta-section";
import { DepartmentsSection } from "@/components/home/departments-section";
import { FeaturedDoctors } from "@/components/home/featured-doctors";
import { Hero } from "@/components/home/hero";
import { HowItWorksSteps } from "@/components/home/how-it-works";
import {
  PatientFeedback,
  TrustSection,
} from "@/components/home/trust-section";

export const metadata: Metadata = {
  title: "CareSync — Telehealth & Specialist Care Booking",
  description:
    "Find verified doctors and clinics in Bangladesh, book in-person or online consultations, pay securely with SSLCommerz and keep your health records in one place.",
};

export default function HomePage() {
  return (
    <div>
      <Hero />
      <FeaturedDoctors />
      <DepartmentsSection />

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">How CareSync works</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            From symptoms to specialist care in four simple steps
          </h2>
          <p className="mt-3 text-muted-foreground">
            One account covers finding a doctor, reserving a slot, paying
            securely and receiving your consultation records.
          </p>
        </div>
        <HowItWorksSteps />
      </section>

      <TrustSection />
      <PatientFeedback />
      <CtaSection />
    </div>
  );
}
