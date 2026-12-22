"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Building,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleExclamationPoint,
  Clock,
  CreditCard,
  Download,
  LoaderCircle,
  MapPin,
  Search,
  Stethoscope,
  UserRound,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { useAuth } from "@/components/auth-provider";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { PrescriptionSummary } from "@/components/dashboard/operator/prescription-form";
import { PaymentHistory } from "@/components/payments/payment-history";
import { RoleBadge } from "@/components/role-badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentsApi } from "@/lib/appointments-api";
import {
  appointmentModeLabels,
  cancellationReasonLabels,
} from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDate,
  formatSlotDateShort,
  formatTime,
  getSlotDateParts,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { paymentsApi } from "@/lib/payments-api";
import { cn } from "@/lib/utils";
import type { AppointmentScope, PublicAppointment } from "@/types/appointments";

const PAGE_SIZE = 5;

const SCOPE_TABS: { value: AppointmentScope; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
];

const CARD_SKELETON_KEYS = ["one", "two", "three"];

function emptyDescription(scope: AppointmentScope): string {
  if (scope === "upcoming") {
    return "Book a consultation with a verified specialist and your upcoming appointments will appear here with their status and details.";
  }
  if (scope === "past") {
    return "Completed and cancelled appointments will be listed here so you always have a record of your care.";
  }
  return "When you book a consultation, your upcoming and past appointments will appear here with their status and consultation details.";
}

interface AppointmentCardProps {
  appointment: PublicAppointment;
  confirming: boolean;
  cancelling: boolean;
  paying: boolean;
  downloadingNotes: boolean;
  paymentError: string | null;
  onAskCancel: () => void;
  onDismissCancel: () => void;
  onConfirmCancel: () => void;
  onPay: () => void;
  onDownloadNotes: () => void;
}

function AppointmentCard({
  appointment,
  confirming,
  cancelling,
  paying,
  downloadingNotes,
  paymentError,
  onAskCancel,
  onDismissCancel,
  onConfirmCancel,
  onPay,
  onDownloadNotes,
}: AppointmentCardProps) {
  const parts = getSlotDateParts(appointment.date);
  const doctor = appointment.doctor;
  const location = doctor.area
    ? `${doctor.area}, ${doctor.city}`
    : doctor.city;
  const isPending = appointment.status === "pending";
  const isCancelled = appointment.status === "cancelled";
  const isInProgress = appointment.status === "in-progress";
  const hasClinicalRecord = Boolean(
    appointment.consultationNotes || appointment.prescription
  );
  const holdUntil = appointment.holdExpiresAt
    ? formatDateTime(appointment.holdExpiresAt)
    : null;

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <time
            dateTime={appointment.date}
            aria-label={formatSlotDate(appointment.date)}
            className="flex w-16 shrink-0 flex-col items-center rounded-lg bg-muted px-2 py-2.5 text-center"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {parts.weekday}
            </span>
            <span className="text-2xl font-bold leading-tight text-foreground">
              {parts.day}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {parts.month} {parts.year}
            </span>
          </time>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">
                <Link
                  href={`/specialists/${doctor.id}`}
                  className="hover:text-primary hover:underline"
                >
                  {doctor.name}
                </Link>
              </h3>
              <AppointmentStatusBadge status={appointment.status} />
              {appointment.status !== "pending" ? (
                <Badge
                  variant={appointment.paymentStatus === "paid" ? "success" : "outline"}
                >
                  {appointment.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {doctor.specialization} · {doctor.department.name}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {appointment.mode === "online" ? (
                  <Video className="h-4 w-4 text-primary" aria-hidden="true" />
                ) : (
                  <Building className="h-4 w-4 text-primary" aria-hidden="true" />
                )}
                {appointmentModeLabels[appointment.mode]}
              </span>
            </div>

            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                {doctor.clinicName}, {doctor.clinicAddress}, {location}
              </span>
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-border pt-3 text-left sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </p>
          <p className="mt-0.5 text-lg font-bold text-foreground">
            {formatCurrency(appointment.fee)}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        <p className="text-sm leading-relaxed text-foreground">
          <span className="font-medium">Symptoms: </span>
          <span className="text-muted-foreground">{appointment.symptoms}</span>
        </p>

        {isInProgress ? (
          <p className="rounded-lg border border-border bg-accent/50 px-3 py-2.5 text-sm text-foreground">
            Your consultation is in progress. Notes and any prescription will
            appear here as your doctor completes the visit.
          </p>
        ) : null}

        {appointment.consultationNotes ? (
          <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                Consultation notes
              </p>
              {appointment.completedAt ? (
                <span className="text-xs text-muted-foreground">
                  Completed {formatDateTime(appointment.completedAt)}
                </span>
              ) : null}
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
              {appointment.consultationNotes}
            </p>
          </div>
        ) : null}

        {appointment.prescription ? (
          <PrescriptionSummary prescription={appointment.prescription} />
        ) : null}

        {hasClinicalRecord ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Download a PDF copy of your consultation notes and prescription
              for your records.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onDownloadNotes}
              disabled={downloadingNotes}
            >
              {downloadingNotes ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {downloadingNotes
                ? "Preparing PDF..."
                : "Download notes (PDF)"}
            </Button>
          </div>
        ) : null}

        {isPending ? (
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {holdUntil ? (
                <>
                  Slot held until{" "}
                  <span className="font-semibold">{holdUntil}</span> (Bangladesh
                  time). Unpaid holds are released automatically when the payment
                  window ends.
                </>
              ) : (
                "Your slot is being held. Unpaid holds are released automatically when the payment window ends."
              )}
            </span>
          </p>
        ) : null}

        {paymentError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <CircleExclamationPoint
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{paymentError}</span>
          </p>
        ) : null}

        {isCancelled ? (
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {appointment.cancellationReason
                ? cancellationReasonLabels[appointment.cancellationReason]
                : "Cancelled"}
            </span>
            {appointment.cancelledAt
              ? ` on ${formatDateTime(appointment.cancelledAt)} (Bangladesh time)`
              : ""}
            . This booking is kept for your records
            {appointment.cancellationReason === "hold_expired"
              ? " and the slot was released for other patients."
              : "."}
          </p>
        ) : null}

        {!isCancelled ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Ref: <span className="font-mono">{appointment.id}</span> · Booked{" "}
              {formatSlotDateShort(appointment.date)}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/specialists/${doctor.id}`}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                View doctor
              </Link>
              {isPending ? (
                <Button
                  size="sm"
                  onClick={onPay}
                  disabled={paying || cancelling || confirming}
                >
                  {paying ? (
                    <LoaderCircle
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {paying ? "Redirecting to payment..." : "Pay now"}
                </Button>
              ) : null}
              {isPending ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onAskCancel}
                  disabled={cancelling || paying}
                >
                  Cancel appointment
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {confirming ? (
          <div
            role="alertdialog"
            aria-label="Confirm appointment cancellation"
            className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-foreground">
              Cancel this appointment and release the slot? This cannot be
              undone — you would need to book a new appointment.
            </p>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onDismissCancel}
                disabled={cancelling || paying}
              >
                Keep appointment
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={onConfirmCancel}
                disabled={cancelling || paying}
              >
                {cancelling ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                {cancelling ? "Cancelling..." : "Yes, cancel"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function PatientOverview() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<AppointmentScope>("upcoming");
  const [page, setPage] = useState(1);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [downloadingNotesId, setDownloadingNotesId] = useState<string | null>(null);
  /** Inline error for the appointment the patient last tried to pay. */
  const [paymentError, setPaymentError] = useState<{
    appointmentId: string;
    message: string;
  } | null>(null);

  const appointmentsQuery = useQuery({
    queryKey: ["appointments", "patient", scope, page],
    queryFn: () => appointmentsApi.list({ scope, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    enabled: Boolean(user),
  });

  const cancelMutation = useMutation({
    mutationFn: (appointmentId: string) => appointmentsApi.cancel(appointmentId),
    onSuccess: () => {
      setConfirmingId(null);
      setPaymentError(null);
      toast.success("Appointment cancelled", {
        description: "The slot has been released for other patients.",
      });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["payments"] });
      void queryClient.invalidateQueries({ queryKey: ["doctor-slots"] });
    },
    onError: (error) => {
      setConfirmingId(null);
      toast.error(getFormErrorDetails(error).message);
      // The hold may have just expired or the status changed; refresh.
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["doctor-slots"] });
    },
  });

  const payMutation = useMutation({
    mutationFn: (appointmentId: string) => paymentsApi.initiate(appointmentId),
    onMutate: () => {
      setPaymentError(null);
    },
    onSuccess: (result) => {
      toast.info("Redirecting to secure payment", {
        description:
          "Complete the payment on the SSLCommerz page. Your slot stays held while you pay.",
      });
      // Full-page navigation to the hosted checkout; the mutation stays
      // pending so the button keeps its "Redirecting..." label until then.
      window.location.assign(result.gatewayUrl);
    },
    onError: (error, appointmentId) => {
      const message = getFormErrorDetails(error).message;
      setPaymentError({ appointmentId, message });
      toast.error(message);
      if (error instanceof ApiError) {
        if (error.status === 401) {
          // Session expired: ask the auth provider to re-check the user.
          void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
        }
        if (error.status === 404 || error.status === 409) {
          // The appointment, hold or payment status changed; refresh everything.
          void queryClient.invalidateQueries({ queryKey: ["appointments"] });
          void queryClient.invalidateQueries({ queryKey: ["payments"] });
          void queryClient.invalidateQueries({ queryKey: ["doctor-slots"] });
        }
      }
    },
  });

  async function handleDownloadNotes(appointmentId: string) {
    setDownloadingNotesId(appointmentId);
    try {
      await appointmentsApi.downloadNotes(appointmentId);
      toast.success("Consultation notes downloaded");
    } catch (error) {
      toast.error(getFormErrorDetails(error).message);
    } finally {
      setDownloadingNotesId(null);
    }
  }

  if (!user) return null;

  const profileIncomplete = !user.phone || !user.bio;
  const appointments = appointmentsQuery.data?.appointments ?? [];
  const meta = appointmentsQuery.data?.meta;
  const from = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const to = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  function selectScope(nextScope: AppointmentScope) {
    setScope(nextScope);
    setPage(1);
    setConfirmingId(null);
    setPaymentError(null);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <DashboardHeader
        eyebrow="Patient Dashboard"
        title={`Welcome back, ${user.name}`}
        description="Manage your appointments, payments and health records from one place."
        action={
          <Link
            href="/specialists"
            className={buttonVariants({ variant: "outline" })}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Find a Specialist
          </Link>
        }
      />

      {profileIncomplete ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Complete your profile
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Add your phone number and a short introduction so clinics can
                  reach you about your appointments.
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Update profile
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <section id="appointments" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              My Appointments
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Track upcoming consultations, revisit past visits and cancel
              unpaid holds before they expire.
            </p>
          </div>
          <RoleBadge role="user" />
        </div>

        <div
          className="inline-flex rounded-lg border border-border bg-muted/50 p-1"
          role="tablist"
          aria-label="Filter appointments"
        >
          {SCOPE_TABS.map((tab) => {
            const active = scope === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectScope(tab.value)}
                className={cn(
                  "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {appointmentsQuery.isPending ? (
          <div
            className="space-y-4"
            role="status"
            aria-label="Loading appointments"
          >
            {CARD_SKELETON_KEYS.map((key) => (
              <Card key={key} aria-hidden="true">
                <CardContent className="space-y-4 p-5">
                  <div className="flex gap-4">
                    <Skeleton className="h-[74px] w-16 shrink-0 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-1/3" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : appointmentsQuery.isError ? (
          <ErrorState
            title="Could not load your appointments"
            message={appointmentsQuery.error.message}
            onRetry={() => void appointmentsQuery.refetch()}
          />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={
              scope === "upcoming"
                ? "No upcoming appointments"
                : scope === "past"
                  ? "No past appointments"
                  : "No appointments yet"
            }
            description={emptyDescription(scope)}
            action={
              <Link href="/specialists" className={buttonVariants()}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Browse Specialists
              </Link>
            }
          />
        ) : (
          <>
            <div
              className={cn(
                "space-y-4 transition-opacity",
                appointmentsQuery.isFetching && "opacity-60"
              )}
              aria-busy={appointmentsQuery.isFetching}
            >
              {appointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  confirming={confirmingId === appointment.id}
                  cancelling={
                    cancelMutation.isPending &&
                    cancelMutation.variables === appointment.id
                  }
                  paying={
                    payMutation.isPending &&
                    payMutation.variables === appointment.id
                  }
                  downloadingNotes={downloadingNotesId === appointment.id}
                  paymentError={
                    paymentError?.appointmentId === appointment.id
                      ? paymentError.message
                      : null
                  }
                  onAskCancel={() => setConfirmingId(appointment.id)}
                  onDismissCancel={() => setConfirmingId(null)}
                  onConfirmCancel={() => cancelMutation.mutate(appointment.id)}
                  onPay={() => payMutation.mutate(appointment.id)}
                  onDownloadNotes={() => void handleDownloadNotes(appointment.id)}
                />
              ))}
            </div>

            {meta ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {from}–{to}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-foreground">{meta.total}</span>{" "}
                  {meta.total === 1 ? "appointment" : "appointments"}
                </p>
                {meta.totalPages > 1 ? (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      disabled={!meta.hasPrevPage || appointmentsQuery.isFetching}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page {meta.page} of {meta.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((current) => current + 1)}
                      disabled={!meta.hasNextPage || appointmentsQuery.isFetching}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </section>

      <PaymentHistory />
    </div>
  );
}
