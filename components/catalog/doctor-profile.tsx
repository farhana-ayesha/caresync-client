"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseMedical,
  Building,
  CalendarCheck,
  Clock,
  GraduationCap,
  MapPin,
  Stethoscope,
  Video,
} from "lucide-react";
import Link from "next/link";
import { RatingSummary } from "@/components/catalog/rating-summary";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { ApiError } from "@/lib/api";
import { catalogApi } from "@/lib/catalog-api";
import { formatCurrency, formatDate } from "@/lib/format";

const PROFILE_SKELETON_KEYS = ["title", "facts", "about", "booking"];

function DoctorProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading doctor profile">
      <Skeleton className="h-4 w-32" />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {PROFILE_SKELETON_KEYS.map((key) => (
            <Card key={key} aria-hidden="true">
              <CardHeader className="space-y-3">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-2/3" />
              </CardHeader>
            </Card>
          ))}
        </div>
        <Card aria-hidden="true">
          <CardHeader className="space-y-3">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

interface DoctorProfileProps {
  doctorId: string;
}

/**
 * Public doctor profile with full credentials, chamber details and the
 * booking panel. The booking panel is filled in by the appointment module.
 */
export function DoctorProfile({ doctorId }: DoctorProfileProps) {
  const doctorQuery = useQuery({
    queryKey: ["doctor", doctorId],
    queryFn: () => catalogApi.doctor(doctorId),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return failureCount < 2;
    },
  });

  const backLink = (
    <Link
      href="/specialists"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to all specialists
    </Link>
  );

  if (doctorQuery.isPending) {
    return <DoctorProfileSkeleton />;
  }

  if (doctorQuery.isError) {
    const notFound =
      doctorQuery.error instanceof ApiError && doctorQuery.error.status === 404;
    return (
      <div className="space-y-6">
        {backLink}
        {notFound ? (
          <EmptyState
            icon={Stethoscope}
            title="Doctor not found"
            description="This profile does not exist or is no longer listed. Browse our verified specialists to find another doctor."
            action={
              <Link href="/specialists" className={buttonVariants({ size: "sm" })}>
                Browse specialists
              </Link>
            }
          />
        ) : (
          <ErrorState
            title="Could not load this profile"
            message={doctorQuery.error.message}
            onRetry={() => void doctorQuery.refetch()}
          />
        )}
      </div>
    );
  }

  const doctor = doctorQuery.data;
  const location = doctor.area
    ? `${doctor.area}, ${doctor.city}`
    : doctor.city;
  const experienceLabel = `${doctor.experienceYears} ${
    doctor.experienceYears === 1 ? "year" : "years"
  }`;

  return (
    <div className="space-y-6">
      {backLink}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <UserAvatar
                  name={doctor.name}
                  imageUrl={doctor.profileImage}
                  size="lg"
                  className="h-20 w-20 text-2xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                      {doctor.name}
                    </h1>
                    {doctor.verifiedBadge ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified by CareSync
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-base font-medium text-primary">
                    {doctor.specialization}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/specialists?department=${encodeURIComponent(doctor.department.slug)}`}
                      className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Badge variant="outline" className="hover:bg-muted">
                        {doctor.department.name}
                      </Badge>
                    </Link>
                    <RatingSummary
                      average={doctor.ratingAverage}
                      count={doctor.ratingCount}
                    />
                  </div>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <GraduationCap
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Qualifications
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-foreground">
                      {doctor.qualifications}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <BriefcaseMedical
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Experience
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-foreground">
                      {experienceLabel} in {doctor.specialization}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <BadgeCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Medical license
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-foreground">
                      {doctor.licenseNumber}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Listed on CareSync since
                    </dt>
                    <dd className="mt-0.5 text-sm font-medium text-foreground">
                      {formatDate(doctor.createdAt)}
                    </dd>
                  </div>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About {doctor.name}</CardTitle>
              <CardDescription>
                Professional summary and chamber information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 text-sm leading-relaxed text-muted-foreground">
              <p>
                {doctor.name} is a {doctor.specialization.toLowerCase()}{" "}
                specialist in the {doctor.department.name} department with{" "}
                {experienceLabel} of experience. Qualifications:{" "}
                {doctor.qualifications}. Medical license number:{" "}
                {doctor.licenseNumber}.
              </p>
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-foreground">
                      {doctor.clinicName}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {doctor.clinicAddress}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">{location}</p>
                  </div>
                </div>
              </div>
              <p className="flex items-start gap-2 text-xs">
                <Building
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                Consultation fee, chamber location and slot availability are
                shown in the booking panel. CareSync does not provide emergency
                care — call 999 in an emergency.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardDescription>Consultation fee</CardDescription>
              <CardTitle className="text-3xl">
                {formatCurrency(doctor.consultationFee)}
              </CardTitle>
              <CardDescription>
                per visit, in-person or online
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <a
                href="#booking"
                className={buttonVariants({ size: "md", className: "w-full" })}
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                Book an appointment
              </a>
              <p className="text-xs leading-relaxed text-muted-foreground">
                You will only be charged after choosing an available slot. Card,
                mobile wallet and bank payments are supported through
                SSLCommerz.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Consultation options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <Building className="h-4 w-4 text-primary" aria-hidden="true" />
                In-person visit at {doctor.clinicName}
              </p>
              <p className="flex items-center gap-2">
                <Video className="h-4 w-4 text-primary" aria-hidden="true" />
                Online video consultation from home
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* The slot picker and payment flow are added by the booking module. */}
      <section id="booking" className="scroll-mt-24" aria-labelledby="booking-heading">
        <Card>
          <CardHeader>
            <CardTitle id="booking-heading" className="text-xl">
              Book an appointment
            </CardTitle>
            <CardDescription>
              Choose a consultation slot with {doctor.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 px-6 py-10 text-center">
              <CalendarCheck
                className="h-8 w-8 text-primary"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-foreground">
                Online slot booking is being set up
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Consultation schedules for {doctor.name} are not open yet.
                Please check back shortly or contact our support team for help
                booking an appointment.
              </p>
              <Link
                href="/contact"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                Contact support
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
