import {
  ArrowRight,
  CalendarCheck,
  CircleCheck,
  CreditCard,
  Search,
  ShieldCheck,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { workflowSteps } from "@/content/how-it-works";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "See how CareSync works: find a verified doctor, pick an available slot, pay securely with SSLCommerz and receive your consultation notes.",
};

const stepIcons: Record<string, LucideIcon> = {
  search: Search,
  calendar: CalendarCheck,
  payment: CreditCard,
  video: Video,
};

const preparationTips = [
  {
    title: "For an in-person visit",
    items: [
      "Bring a photo ID and any previous prescriptions or test reports.",
      "Arrive at the chamber 10–15 minutes before your slot time.",
      "Show your booking confirmation from the patient dashboard at reception.",
    ],
  },
  {
    title: "For an online consultation",
    items: [
      "Join from a quiet place with a stable internet connection.",
      "Keep your current medicines and recent test reports nearby.",
      "Join the consultation link from your appointment a few minutes early.",
    ],
  },
  {
    title: "Payments and receipts",
    items: [
      "Consultation fees are shown in Bangladeshi Taka (BDT) before you book.",
      "Pay by card, mobile wallet or bank through the secure SSLCommerz gateway.",
      "Download a PDF receipt from your dashboard at any time after payment.",
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold text-primary">How CareSync works</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          From symptoms to specialist care in four simple steps
        </h1>
        <p className="mt-4 text-muted-foreground">
          CareSync brings doctor discovery, guaranteed appointment slots, secure
          payments and digital consultation records together in one place.
        </p>
      </div>

      <ol className="mt-12 space-y-5">
        {workflowSteps.map((step, index) => {
          const Icon = stepIcons[step.icon] ?? Search;
          return (
            <li key={step.title}>
              <Card>
                <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
                  <div className="flex items-center gap-3 sm:flex-col">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold text-muted-foreground">
                      Step {index + 1}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-primary">
                      {step.summary}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {step.detail}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>

      <section className="mt-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Preparing for your consultation
          </h2>
          <p className="mt-3 text-muted-foreground">
            A few simple steps help you get the most out of every appointment.
          </p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {preparationTips.map((tip) => (
            <Card key={tip.title} className="h-full">
              <CardHeader>
                <CardTitle className="text-lg">{tip.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm text-muted-foreground">
                  {tip.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CircleCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-card p-8 text-center sm:p-10">
        <ShieldCheck
          className="mx-auto h-8 w-8 text-primary"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
          Ready to find your specialist?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
          Browse verified doctors across cardiology, neurology, pediatrics,
          dermatology, orthopedics and general medicine.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/specialists" className={buttonVariants({ size: "lg" })}>
            Find a Specialist
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/contact"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Contact Support
          </Link>
        </div>
      </section>
    </div>
  );
}
