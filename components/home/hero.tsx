"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Search,
  ShieldCheck,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { catalogApi } from "@/lib/catalog-api";
import { formatCount } from "@/lib/format";

const highlights = [
  {
    icon: BadgeCheck,
    title: "Admin-verified specialists",
    description: "Licenses and qualifications are checked before listing.",
  },
  {
    icon: CalendarCheck,
    title: "Real-time slot availability",
    description: "Held slots and instant confirmation prevent double booking.",
  },
  {
    icon: ShieldCheck,
    title: "Secure SSLCommerz payments",
    description: "Pay by card, mobile wallet or bank and get a PDF receipt.",
  },
];

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");

  const clinicsQuery = useQuery({
    queryKey: ["clinics"],
    queryFn: catalogApi.clinics,
  });
  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: catalogApi.departments,
  });
  const statsQuery = useQuery({
    queryKey: ["stats"],
    queryFn: catalogApi.stats,
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city) params.set("city", city);
    const value = params.toString();
    router.push(value ? `/specialists?${value}` : "/specialists");
  }

  const cities = clinicsQuery.data?.cities ?? [];
  const departments = departmentsQuery.data ?? [];
  const stats = statsQuery.data;

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,var(--accent),transparent_60%)]"
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />

      <MotionConfig reducedMotion="user">
        <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Telehealth &amp; specialist care booking
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Find the right specialist.{" "}
              <span className="text-primary">Book care that fits your life.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Search verified doctors by specialty, clinic or city, pick a slot
              that works for you, pay securely and manage every visit from one
              dashboard.
            </p>

            <form
              onSubmit={handleSearch}
              role="search"
              aria-label="Find a specialist"
              className="mt-8 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
            >
              <div className="grid gap-3 sm:grid-cols-[1.3fr_0.9fr_auto] sm:items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="hero-search">Specialty, doctor or clinic</Label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="hero-search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="e.g. Cardiologist, Dhanmondi"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="hero-city">City</Label>
                  <Select
                    id="hero-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                  >
                    <option value="">All cities</option>
                    {cities.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" size="md" className="sm:h-10">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search
                </Button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Popular departments:
              </span>
              {departments.slice(0, 4).map((department) => (
                <Link
                  key={department.id}
                  href={`/specialists?department=${encodeURIComponent(department.slug)}`}
                  className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  {department.name}
                </Link>
              ))}
              {departments.length === 0 ? (
                <Link
                  href="/specialists"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Browse all specialists
                </Link>
              ) : null}
            </div>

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
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
            className="relative"
          >
            <div className="rounded-2xl border border-border bg-card p-6 shadow-lg sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Care that keeps pace with you
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Live platform snapshot
                  </p>
                </div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-muted/60 p-3">
                  <dt className="text-xs text-muted-foreground">Verified doctors</dt>
                  <dd className="mt-1 text-2xl font-bold text-foreground">
                    {stats ? formatCount(stats.doctors) : "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <dt className="text-xs text-muted-foreground">Departments</dt>
                  <dd className="mt-1 text-2xl font-bold text-foreground">
                    {stats ? formatCount(stats.departments) : "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <dt className="text-xs text-muted-foreground">Avg. rating</dt>
                  <dd className="mt-1 text-2xl font-bold text-foreground">
                    {stats && stats.totalReviews > 0
                      ? stats.averageRating.toFixed(1)
                      : "—"}
                  </dd>
                </div>
              </dl>

              <ul className="mt-6 space-y-4">
                {highlights.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </MotionConfig>
    </section>
  );
}
