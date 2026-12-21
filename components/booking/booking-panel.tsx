"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building,
  CalendarCheck,
  CircleCheck,
  Clock,
  Info,
  LoaderCircle,
  Lock,
  MapPin,
  RefreshCw,
  Stethoscope,
  UserRound,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Label, Textarea } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentsApi } from "@/lib/appointments-api";
import { appointmentModeLabels } from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDateShort,
  formatTime,
  getSlotDateParts,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import type { PublicAppointment, PublicSlot } from "@/types/appointments";
import type { PublicDoctor } from "@/types/catalog";

interface SlotDay {
  date: string;
  slots: PublicSlot[];
}

function groupSlotsByDate(slots: PublicSlot[]): SlotDay[] {
  const days: SlotDay[] = [];
  for (const slot of slots) {
    const last = days[days.length - 1];
    if (last && last.date === slot.date) {
      last.slots.push(slot);
    } else {
      days.push({ date: slot.date, slots: [slot] });
    }
  }
  return days;
}

const DATE_SKELETON_KEYS = ["d1", "d2", "d3", "d4", "d5"];
const TIME_SKELETON_KEYS = ["t1", "t2", "t3", "t4", "t5", "t6"];

function BookingPanelSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading available slots">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <div className="flex gap-2">
          {DATE_SKELETON_KEYS.map((key) => (
            <Skeleton key={key} className="h-[74px] w-16 shrink-0 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="flex flex-wrap gap-2">
          {TIME_SKELETON_KEYS.map((key) => (
            <Skeleton key={key} className="h-14 w-28 rounded-lg" />
          ))}
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-10 w-48" />
    </div>
  );
}

interface BookingSummaryProps {
  doctor: PublicDoctor;
  slot: PublicSlot;
}

function BookingSummary({ doctor, slot }: BookingSummaryProps) {
  return (
    <dl className="grid gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm sm:grid-cols-2">
      <div className="flex items-start gap-2.5">
        <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Doctor
          </dt>
          <dd className="mt-0.5 font-medium text-foreground">{doctor.name}</dd>
        </div>
      </div>
      <div className="flex items-start gap-2.5">
        <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Date &amp; time
          </dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {formatSlotDateShort(slot.date)} · {formatTime(slot.startTime)} –{" "}
            {formatTime(slot.endTime)}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-2.5">
        {slot.mode === "online" ? (
          <Video className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <Building className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        )}
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Consultation type
          </dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {appointmentModeLabels[slot.mode]}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-2.5">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {formatCurrency(slot.consultationFee)}
          </dd>
        </div>
      </div>
    </dl>
  );
}

interface BookingPanelProps {
  doctor: PublicDoctor;
}

/**
 * Slot picker and booking form shown on a doctor's profile.
 * Patients choose a date and time, describe their symptoms and reserve the
 * slot. The backend holds the slot for a short payment window.
 */
export function BookingPanel({ doctor }: BookingPanelProps) {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [symptomError, setSymptomError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [bookedAppointment, setBookedAppointment] =
    useState<PublicAppointment | null>(null);
  const [switchingAccount, setSwitchingAccount] = useState(false);

  const bookingPath = `/specialists/${doctor.id}#booking`;
  const isPatient = user?.role === "user";

  const slotsQuery = useQuery({
    queryKey: ["doctor-slots", doctor.id],
    queryFn: () => appointmentsApi.doctorSlots(doctor.id),
    staleTime: 15_000,
    enabled: isPatient,
  });

  const slots = useMemo(() => slotsQuery.data ?? [], [slotsQuery.data]);
  const days = useMemo(() => groupSlotsByDate(slots), [slots]);

  const activeDate =
    days.find((day) => day.date === selectedDate)?.date ?? days[0]?.date ?? null;
  const activeDay = days.find((day) => day.date === activeDate) ?? null;
  const selectedSlot =
    activeDay?.slots.find((slot) => slot.id === selectedSlotId) ?? null;

  const bookMutation = useMutation({
    mutationFn: (payload: { slotId: string; symptoms: string }) =>
      appointmentsApi.book(payload.slotId, payload.symptoms),
    onSuccess: (appointment) => {
      setBookedAppointment(appointment);
      setSymptoms("");
      setSelectedSlotId(null);
      setSelectedDate(null);
      setSymptomError(undefined);
      setFormError(null);
      void queryClient.invalidateQueries({
        queryKey: ["doctor-slots", doctor.id],
      });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast.success("Appointment reserved", {
        description: "Your slot is on hold. View it in My Appointments.",
      });
    },
    onError: (error) => {
      const details = getFormErrorDetails(error);
      setFormError(details.message);
      setSymptomError(details.fieldErrors.symptoms);
      toast.error(details.message);

      if (error instanceof ApiError) {
        if (error.status === 401) {
          void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
          return;
        }
        // The slot may have just been taken or expired; refresh availability.
        if (
          error.status === 404 ||
          error.status === 409 ||
          error.code === "SLOT_IN_PAST" ||
          error.code === "SLOT_NOT_FOUND"
        ) {
          void queryClient.invalidateQueries({
            queryKey: ["doctor-slots", doctor.id],
          });
        }
      }
    },
  });

  function selectDate(date: string) {
    setSelectedDate(date);
    setSelectedSlotId(null);
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSlot) {
      setFormError("Please choose an available date and time slot.");
      return;
    }
    const trimmed = symptoms.trim();
    if (trimmed.length < 5) {
      setSymptomError("Please describe your symptoms in at least 5 characters.");
      return;
    }
    if (trimmed.length > 1000) {
      setSymptomError("Symptoms must be at most 1000 characters.");
      return;
    }
    setSymptomError(undefined);
    setFormError(null);
    bookMutation.mutate({ slotId: selectedSlot.id, symptoms: trimmed });
  }

  function handleBookAnother() {
    setBookedAppointment(null);
    setSymptoms("");
    setSymptomError(undefined);
    setFormError(null);
    setSelectedSlotId(null);
    void slotsQuery.refetch();
  }

  async function handleSwitchAccount() {
    setSwitchingAccount(true);
    try {
      await logout();
      router.push(`/login?next=${encodeURIComponent(bookingPath)}`);
    } finally {
      setSwitchingAccount(false);
    }
  }

  function renderContent() {
    if (authLoading) {
      return <BookingPanelSkeleton />;
    }

    if (!user) {
      return (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 text-base font-semibold text-foreground">
            Log in to book an appointment
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            You need a patient account to reserve a slot with {doctor.name}.
            After logging in, you will come straight back to this booking
            panel.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(bookingPath)}`}
              className={buttonVariants()}
            >
              Log in to book
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(bookingPath)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Create patient account
            </Link>
          </div>
        </div>
      );
    }

    if (!isPatient) {
      return (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <Info className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 text-base font-semibold text-foreground">
            Bookings are made from patient accounts
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            You are currently signed in as a {user.role === "operator" ? "doctor / clinic" : "admin"}{" "}
            account. Switch to a patient account to book a consultation with{" "}
            {doctor.name}.
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => void handleSwitchAccount()}
            disabled={switchingAccount}
          >
            {switchingAccount ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserRound className="h-4 w-4" aria-hidden="true" />
            )}
            Switch account
          </Button>
        </div>
      );
    }

    if (bookedAppointment) {
      const holdUntil = bookedAppointment.holdExpiresAt
        ? formatDateTime(bookedAppointment.holdExpiresAt)
        : null;
      return (
        <div className="flex flex-col items-center rounded-lg border border-primary/25 bg-accent/50 px-5 py-8 text-center sm:px-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CircleCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            Appointment reserved
          </h3>
          <p className="mt-1 max-w-lg text-sm text-muted-foreground">
            Your slot with {bookedAppointment.doctor.name} is held
            {holdUntil ? (
              <>
                {" "}
                until <span className="font-medium text-foreground">{holdUntil}</span>{" "}
                (Bangladesh time)
              </>
            ) : (
              " for a short payment window"
            )}
            . Unpaid holds are released automatically when the window ends. You
            can view or cancel this reservation from your dashboard.
          </p>

          <dl className="mt-5 grid w-full max-w-md gap-2.5 rounded-lg border border-border bg-card p-4 text-left text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Date</dt>
              <dd className="text-right font-medium text-foreground">
                {formatSlotDateShort(bookedAppointment.date)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Time</dt>
              <dd className="text-right font-medium text-foreground">
                {formatTime(bookedAppointment.startTime)} –{" "}
                {formatTime(bookedAppointment.endTime)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Consultation</dt>
              <dd className="text-right font-medium text-foreground">
                {appointmentModeLabels[bookedAppointment.mode]}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Fee</dt>
              <dd className="text-right font-medium text-foreground">
                {formatCurrency(bookedAppointment.fee)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-2.5">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="text-right font-medium text-amber-700 dark:text-amber-300">
                Pending payment
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard/patient#appointments"
              className={buttonVariants()}
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              View my appointments
            </Link>
            <Button variant="outline" onClick={handleBookAnother}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Book another slot
            </Button>
          </div>
        </div>
      );
    }

    if (slotsQuery.isPending) {
      return <BookingPanelSkeleton />;
    }

    if (slotsQuery.isError) {
      return (
        <ErrorState
          title="Could not load available slots"
          message={slotsQuery.error.message}
          onRetry={() => void slotsQuery.refetch()}
        />
      );
    }

    if (slots.length === 0) {
      return (
        <EmptyState
          icon={CalendarCheck}
          title="No available slots right now"
          description={`${doctor.name} has no open consultation slots in the next two weeks. Please check back later or contact our support team for help.`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void slotsQuery.refetch()}
                disabled={slotsQuery.isFetching}
              >
                <RefreshCw
                  className={cn("h-4 w-4", slotsQuery.isFetching && "animate-spin")}
                  aria-hidden="true"
                />
                Refresh availability
              </Button>
              <Link
                href="/contact"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Contact support
              </Link>
            </div>
          }
        />
      );
    }

    const activeParts = activeDay ? getSlotDateParts(activeDay.date) : null;

    return (
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </div>
        ) : null}

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-foreground">
            1. Choose a date
          </h3>
          <div
            className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            role="group"
            aria-label="Available dates"
          >
            {days.map((day) => {
              const parts = getSlotDateParts(day.date);
              const isActive = day.date === activeDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => selectDate(day.date)}
                  aria-pressed={isActive}
                  aria-label={`${formatSlotDateShort(day.date)}, ${day.slots.length} ${
                    day.slots.length === 1 ? "slot" : "slots"
                  }`}
                  className={cn(
                    "flex h-[74px] w-16 shrink-0 flex-col items-center justify-center rounded-xl border text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent"
                  )}
                >
                  <span className="text-[11px] font-medium uppercase tracking-wide opacity-80">
                    {parts.weekday}
                  </span>
                  <span className="text-lg font-bold leading-tight">{parts.day}</span>
                  <span className="text-[11px] opacity-80">{parts.month}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              2. Choose a time
            </h3>
            {activeDay && activeParts ? (
              <p className="text-xs text-muted-foreground">
                {activeParts.weekday}, {activeParts.day} {activeParts.monthLong}{" "}
                {activeParts.year} · {activeDay.slots.length}{" "}
                {activeDay.slots.length === 1 ? "slot" : "slots"} available
              </p>
            ) : null}
          </div>
          <div
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            role="group"
            aria-label="Available times"
          >
            {activeDay?.slots.map((slot) => {
              const isSelected = slot.id === selectedSlotId;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlotId(slot.id);
                    setFormError(null);
                  }}
                  aria-pressed={isSelected}
                  title={`Ends at ${formatTime(slot.endTime)} · ${formatCurrency(
                    slot.consultationFee
                  )}`}
                  className={cn(
                    "flex flex-col items-start gap-0.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent"
                  )}
                >
                  <span className="font-semibold">{formatTime(slot.startTime)}</span>
                  <span
                    className={cn(
                      "flex items-center gap-1.5 text-xs",
                      isSelected ? "opacity-90" : "text-muted-foreground"
                    )}
                  >
                    {slot.mode === "online" ? (
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Building className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {slot.mode === "online" ? "Online" : "In-person"} ·{" "}
                    {formatCurrency(slot.consultationFee)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedSlot ? (
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-foreground">
              3. Review your selection
            </h3>
            <BookingSummary doctor={doctor} slot={selectedSlot} />
          </div>
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3.5 py-3 text-sm text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Pick a date and time above to continue with your booking.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="booking-symptoms">
            {selectedSlot ? "4." : "3."} Describe your symptoms{" "}
            <span className="font-normal text-muted-foreground">(required)</span>
          </Label>
          <Textarea
            id="booking-symptoms"
            rows={4}
            maxLength={1000}
            value={symptoms}
            onChange={(event) => {
              setSymptoms(event.target.value);
              if (symptomError) setSymptomError(undefined);
            }}
            placeholder="Briefly describe what you are experiencing, how long it has been going on and any medicines you are taking."
            aria-invalid={Boolean(symptomError)}
            aria-describedby="booking-symptoms-help"
          />
          <div className="flex items-start justify-between gap-3">
            <FieldError message={symptomError} />
            <p
              id="booking-symptoms-help"
              className="shrink-0 text-xs text-muted-foreground"
            >
              {symptoms.trim().length}/1000
            </p>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Your description is shared only with the treating doctor. For
            in-person visits, the chamber address is {doctor.clinicName},{" "}
            {doctor.clinicAddress}
            {doctor.area ? `, ${doctor.area}` : ""}, {doctor.city}.
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            Reserving a slot holds it for a short payment window. Unpaid holds
            are released automatically so other patients can book.
          </p>
          <Button
            type="submit"
            size="lg"
            disabled={!selectedSlot || bookMutation.isPending}
            className="shrink-0"
          >
            {bookMutation.isPending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            )}
            {bookMutation.isPending ? "Reserving..." : "Reserve this slot"}
          </Button>
        </div>

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          CareSync does not provide emergency care. If your symptoms are severe
          or life-threatening, call 999 or go to the nearest emergency
          department instead of booking online.
        </p>
      </form>
    );
  }

  return (
    <section id="booking" className="scroll-mt-24" aria-labelledby="booking-heading">
      <Card>
        <CardHeader>
          <CardTitle id="booking-heading" className="text-xl">
            Book an appointment
          </CardTitle>
          <CardDescription>
            Choose an available consultation slot with {doctor.name}. Times are
            shown in Bangladesh time (Asia/Dhaka).
          </CardDescription>
        </CardHeader>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </section>
  );
}
