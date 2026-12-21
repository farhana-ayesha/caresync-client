import {
  BadgeCheck,
  BriefcaseMedical,
  GraduationCap,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { RatingSummary } from "@/components/catalog/rating-summary";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { UserAvatar } from "@/components/user-avatar";
import { formatCurrency } from "@/lib/format";
import type { PublicDoctor } from "@/types/catalog";

export function DoctorCard({ doctor }: { doctor: PublicDoctor }) {
  const location = doctor.area
    ? `${doctor.area}, ${doctor.city}`
    : doctor.city;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="space-y-4">
        <div className="flex items-start gap-3">
          <UserAvatar
            name={doctor.name}
            imageUrl={doctor.profileImage}
            size="lg"
            className="h-16 w-16 text-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="truncate text-base font-semibold text-foreground">
                {doctor.name}
              </h3>
              {doctor.verifiedBadge ? (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary"
                  title="Credentials verified by CareSync"
                >
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  Verified
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-sm font-medium text-primary">
              {doctor.specialization}
            </p>
            <div className="mt-2">
              <Badge variant="outline">{doctor.department.name}</Badge>
            </div>
          </div>
        </div>

        <RatingSummary
          average={doctor.ratingAverage}
          count={doctor.ratingCount}
        />
      </CardHeader>

      <CardContent className="flex-1 space-y-2.5 text-sm text-muted-foreground">
        <p className="flex items-start gap-2">
          <GraduationCap
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="line-clamp-1">{doctor.qualifications}</span>
        </p>
        <p className="flex items-start gap-2">
          <BriefcaseMedical
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            {doctor.experienceYears}{" "}
            {doctor.experienceYears === 1 ? "year" : "years"} of experience
          </span>
        </p>
        <p className="flex items-start gap-2">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="line-clamp-2">
            {doctor.clinicName}, {location}
          </span>
        </p>
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-3 border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-muted-foreground">Consultation fee</span>
          <span className="text-base font-semibold text-foreground">
            {formatCurrency(doctor.consultationFee)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/specialists/${doctor.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View Profile
          </Link>
          <Link
            href={`/specialists/${doctor.id}#booking`}
            className={buttonVariants({ size: "sm" })}
          >
            Book Now
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
