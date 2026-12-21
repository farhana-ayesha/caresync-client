import {
  ArrowRight,
  Bot,
  CalendarCheck,
  CreditCard,
  ShieldCheck,
  Video,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const highlights = [
  {
    icon: CalendarCheck,
    title: "Easy booking",
    description:
      "Choose a doctor, pick an available time slot and confirm your appointment in a few simple steps.",
  },
  {
    icon: Video,
    title: "In-person or online",
    description:
      "Visit the clinic in person or consult from home through an online appointment, depending on what the doctor offers.",
  },
  {
    icon: ShieldCheck,
    title: "Verified specialists",
    description:
      "Doctors and clinics are reviewed by our admin team before they can receive appointments on CareSync.",
  },
  {
    icon: CreditCard,
    title: "Secure payments & receipts",
    description:
      "Pay for your consultation through SSLCommerz and download a PDF receipt from your dashboard any time.",
  },
  {
    icon: Bot,
    title: "AI health assistant",
    description:
      "Describe your symptoms to get general guidance and suggested specialists. It does not replace a doctor.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--accent),transparent_65%)]"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Telehealth &amp; specialist care booking
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Find the right specialist.{" "}
              <span className="text-primary">Book care that fits your life.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
              CareSync brings verified doctors, clinics and departments together
              in one place, so you can book an appointment, pay securely and
              manage your visits from a single dashboard.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/specialists" className={buttonVariants({ size: "lg" })}>
                Find a Specialist
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/how-it-works"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Everything you need for a smoother visit
          </h2>
          <p className="mt-3 text-muted-foreground">
            One account covers booking, payments, prescriptions and follow-ups
            with every clinic on the platform.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {item.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}

          <Card className="flex flex-col justify-between bg-primary text-primary-foreground sm:col-span-2 lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-primary-foreground">
                Ready to see a doctor?
              </CardTitle>
              <CardDescription className="text-primary-foreground/80">
                Browse our specialists and find a time that works for you.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/specialists"
                className={buttonVariants({ variant: "secondary" })}
              >
                Browse Specialists
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
