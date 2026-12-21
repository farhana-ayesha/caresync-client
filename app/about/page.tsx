import {
  ArrowRight,
  BadgeCheck,
  Building,
  ClipboardCheck,
  HeartHandshake,
  Lock,
  Mail,
  Siren,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  advisoryTeam,
  clinicalStandards,
  partnerCenters,
  siteConfig,
} from "@/content/site";

export const metadata: Metadata = {
  title: "About CareSync",
  description:
    "Learn about CareSync's mission to make verified specialist care accessible across Bangladesh, our clinical standards, advisory team and partner centers.",
};

const standardIcons: Record<string, LucideIcon> = {
  verification: BadgeCheck,
  privacy: Lock,
  evidence: ClipboardCheck,
  pricing: Wallet,
  emergency: Siren,
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-semibold text-primary">About CareSync</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Making verified specialist care easier to reach
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Finding a trusted specialist with clear schedules and transparent
          pricing should not be difficult. CareSync connects patients with
          verified doctors, private clinics and diagnostic centers across
          Bangladesh, and brings scheduling, secure payment and consultation
          records into one organised platform.
        </p>
      </section>

      <section className="mt-14 grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle className="mt-2">Our mission</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Give every patient a simple, trustworthy way to find the right
            specialist and book an appointment that is guaranteed to be theirs.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle className="mt-2">What we offer</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Verified doctor profiles, real-time slot availability, in-person and
            online consultations, SSLCommerz payments, PDF receipts, digital
            prescriptions and an AI health assistant for general guidance.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle className="mt-2">Who we serve</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            Patients looking for specialist care, doctors and clinics who want a
            reliable booking channel, and administrators who keep the platform
            safe, verified and accountable.
          </CardContent>
        </Card>
      </section>

      <section className="mt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Clinical standards</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            The principles behind every booking
          </h2>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {clinicalStandards.map((standard) => {
            const Icon = standardIcons[standard.icon] ?? BadgeCheck;
            return (
              <Card key={standard.title} className="h-full">
                <CardHeader>
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-base">{standard.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {standard.description}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Advisory team</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Guided by experienced clinicians
          </h2>
          <p className="mt-3 text-muted-foreground">
            Our clinical advisors help keep medical information accurate,
            conservative and safe for patients.
          </p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {advisoryTeam.map((member) => (
            <Card key={member.name}>
              <CardHeader>
                <CardTitle className="text-lg">{member.name}</CardTitle>
                <CardDescription className="font-medium text-primary">
                  {member.role}
                </CardDescription>
                <CardDescription>{member.credentials}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted-foreground">
                {member.focus}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Partner centers</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Clinics in our network
          </h2>
          <p className="mt-3 text-muted-foreground">
            A growing network of clinics and diagnostic centers where CareSync
            specialists see patients.
          </p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {partnerCenters.map((center) => (
            <Card key={center.name} className="h-full">
              <CardHeader>
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building className="h-5 w-5" aria-hidden="true" />
                </span>
                <CardTitle className="text-base">{center.name}</CardTitle>
                <CardDescription>{center.city}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {center.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
                  >
                    {specialty}
                  </span>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-card p-8 text-center sm:p-10">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Have a question or want to partner with us?
        </h2>
        <p className="mx-auto mt-2 flex max-w-xl flex-col items-center gap-1 text-sm text-muted-foreground">
          <span>
            Our support team replies by email, {siteConfig.supportHours.toLowerCase()}.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {siteConfig.supportEmail}
          </span>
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
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
