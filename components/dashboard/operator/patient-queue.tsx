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
  CircleCheck,
  Clock,
  Download,
  LoaderCircle,
  Pill,
  Play,
  Stethoscope,
  Video,
} from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { PrescriptionForm, PrescriptionSummary } from "@/components/dashboard/operator/prescription-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Label, Textarea } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentsApi } from "@/lib/appointments-api";
import { appointmentModeLabels, cancellationReasonLabels } from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDate,
  formatTime,
  getSlotDateParts,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import type {
  AppointmentScope,
  AttendanceStatus,
  PublicAppointment,
} from "@/types/appointments";

const PAGE_SIZE = 5;
const CARD_SKELETON_KEYS = ["one", "two", "three"];

const SCOPE_TABS: { value: AppointmentScope; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Completed & cancelled" },
  { value: "all", label: "All" },
];

const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  awaiting: "Awaiting patient",
  present: "Present",
  "no-show": "No-show",
};

const ATTENDANCE_BADGE: Record<
  AttendanceStatus,
  "success" | "danger" | "outline"
> = {
  awaiting: "outline",
  present: "success",
  "no-show": "danger",
};

function emptyTitle(scope: AppointmentScope): string {
  if (scope === "upcoming") return "No patients in your queue yet";
  if (scope === "past") return "No past consultations yet";
  return "No appointments yet";
}

function emptyDescription(scope: AppointmentScope): string {
  if (scope === "upcoming") {
    return "Confirmed and in-progress consultations appear here with patient details and queue actions. Pending bookings join the queue once payment is confirmed.";
  }
  if (scope === "past") {
    return "Completed and cancelled consultations are listed here so you can review notes and prescriptions at any time.";
  }
  return "When patients book your consultation slots, their appointments will appear here.";
}

interface CompleteConsultationFormProps {
  appointmentId: string;
  onDone: () => void;
  onCancel: () => void;
}

/** Notes form shown when the doctor finishes an in-progress consultation. */
function CompleteConsultationForm({
  appointmentId,
  onDone,
  onCancel,
}: CompleteConsultationFormProps) {
  const queryClient = useQueryClient();
  const notesId = useId();
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (consultationNotes: string) =>
      appointmentsApi.completeConsultation(appointmentId, consultationNotes),
    onSuccess: () => {
      toast.success("Consultation completed", {
        description:
          "The visit is marked completed. Find it under Completed & cancelled to download or revise the notes.",
      });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["operator", "analytics"] });
      onDone();
    },
    onError: (mutationError) => {
      const details = getFormErrorDetails(mutationError);
      setError(details.fieldErrors.consultationNotes ?? details.message);
      toast.error(details.message);
      if (mutationError instanceof ApiError && mutationError.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      }
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = notes.trim();
    if (trimmed.length < 5) {
      setError("Please write at least 5 characters of consultation notes.");
      return;
    }
    setError(null);
    mutation.mutate(trimmed);
  }

  const pending = mutation.isPending;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-lg border border-primary/30 bg-accent/40 p-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor={notesId}>Consultation notes</Label>
        <Textarea
          id={notesId}
          className="min-h-32"
          placeholder="Summarise your findings, assessment, advice and follow-up plan. These notes are shared with the patient and included in the downloadable PDF."
          maxLength={4000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          disabled={pending}
          aria-invalid={Boolean(error)}
        />
        <FieldError message={error ?? undefined} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {pending ? "Saving..." : "Mark as completed"}
        </Button>
        <Button variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** One patient appointment card with all queue actions for the doctor. */
function QueueAppointmentCard({
  appointment,
}: {
  appointment: PublicAppointment;
}) {
  const queryClient = useQueryClient();
  const [showComplete, setShowComplete] = useState(false);
  const [showPrescription, setShowPrescription] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const parts = getSlotDateParts(appointment.date);
  const patient = appointment.patient;
  const isPending = appointment.status === "pending";
  const isConfirmed = appointment.status === "confirmed";
  const isInProgress = appointment.status === "in-progress";
  const isCompleted = appointment.status === "completed";
  const isCancelled = appointment.status === "cancelled";
  const hasClinicalRecord = Boolean(
    appointment.consultationNotes || appointment.prescription
  );

  function invalidateQueue() {
    void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    void queryClient.invalidateQueries({ queryKey: ["operator", "analytics"] });
  }

  const attendanceMutation = useMutation({
    mutationFn: (attendance: "present" | "no-show") =>
      appointmentsApi.markAttendance(appointment.id, attendance),
    onSuccess: (updated) => {
      toast.success(
        updated.attendance === "present"
          ? "Patient marked present"
          : "Patient marked as no-show"
      );
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (error) => {
      toast.error(getFormErrorDetails(error).message);
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      }
    },
  });

  const startMutation = useMutation({
    mutationFn: () => appointmentsApi.startConsultation(appointment.id),
    onSuccess: () => {
      toast.success("Consultation started", {
        description:
          "The patient is marked present. Add notes and a prescription, then mark the visit completed.",
      });
      invalidateQueue();
    },
    onError: (error) => {
      toast.error(getFormErrorDetails(error).message);
      if (error instanceof ApiError && error.status === 409) {
        invalidateQueue();
      }
    },
  });

  async function handleDownload() {
    setDownloading(true);
    try {
      await appointmentsApi.downloadNotes(appointment.id);
      toast.success("Consultation notes downloaded");
    } catch (error) {
      toast.error(getFormErrorDetails(error).message);
    } finally {
      setDownloading(false);
    }
  }

  const attendanceBlock = (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-foreground">Attendance</span>
        <Badge variant={ATTENDANCE_BADGE[appointment.attendance]}>
          {ATTENDANCE_LABELS[appointment.attendance]}
        </Badge>
        {appointment.attendedAt ? (
          <span className="text-xs text-muted-foreground">
            Marked {formatDateTime(appointment.attendedAt)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        <Button
          variant={appointment.attendance === "present" ? "secondary" : "outline"}
          size="sm"
          onClick={() => attendanceMutation.mutate("present")}
          disabled={attendanceMutation.isPending}
        >
          Mark present
        </Button>
        <Button
          variant={appointment.attendance === "no-show" ? "secondary" : "outline"}
          size="sm"
          onClick={() => attendanceMutation.mutate("no-show")}
          disabled={attendanceMutation.isPending}
        >
          No-show
        </Button>
      </div>
    </div>
  );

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
                {patient?.name ?? "Patient"}
              </h3>
              <AppointmentStatusBadge status={appointment.status} />
              {!isPending ? (
                <Badge
                  variant={
                    appointment.paymentStatus === "paid" ? "success" : "outline"
                  }
                >
                  {appointment.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {appointment.doctor.specialization} ·{" "}
              {appointment.doctor.department.name}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                {formatTime(appointment.startTime)} –{" "}
                {formatTime(appointment.endTime)}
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

            {patient ? (
              <p className="text-sm text-muted-foreground">
                {patient.email}
                {patient.phone ? ` · ${patient.phone}` : ""}
              </p>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 border-t border-border pt-3 text-left sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {isPending ? "Unpaid fee" : "Consultation fee"}
          </p>
          <p className="mt-0.5 text-lg font-bold text-foreground">
            {formatCurrency(appointment.fee)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ref: <span className="font-mono">{appointment.id}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4 border-t border-border pt-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Presenting symptoms
          </p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground">
            {appointment.symptoms}
          </p>
        </div>

        {isPending ? (
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Waiting for payment confirmation — this booking is not in your
              consultation queue yet.
              {appointment.holdExpiresAt ? (
                <>
                  {" "}
                  The slot is held until{" "}
                  <span className="font-semibold">
                    {formatDateTime(appointment.holdExpiresAt)}
                  </span>{" "}
                  (Bangladesh time).
                </>
              ) : null}
            </span>
          </p>
        ) : null}

        {isConfirmed ? (
          <>
            {attendanceBlock}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Starting the consultation marks the patient present and moves
                the visit to In progress.
              </p>
              <Button
                size="sm"
                onClick={() => startMutation.mutate()}
                disabled={startMutation.isPending}
              >
                {startMutation.isPending ? (
                  <LoaderCircle
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {startMutation.isPending ? "Starting..." : "Start consultation"}
              </Button>
            </div>
          </>
        ) : null}

        {isInProgress ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Consultation started
                {appointment.startedAt
                  ? ` ${formatDateTime(appointment.startedAt)}`
                  : ""}
              </p>
            </div>
            {attendanceBlock}
            {showComplete ? (
              <CompleteConsultationForm
                appointmentId={appointment.id}
                onDone={() => setShowComplete(false)}
                onCancel={() => setShowComplete(false)}
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  When the visit is finished, write your consultation notes and
                  mark it completed.
                </p>
                <Button size="sm" onClick={() => setShowComplete(true)}>
                  <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Complete consultation
                </Button>
              </div>
            )}
          </>
        ) : null}

        {isCompleted ? (
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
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
              {appointment.consultationNotes ??
                "No consultation notes were recorded."}
            </p>
          </div>
        ) : null}

        {isInProgress || isCompleted ? (
          showPrescription ? (
            <PrescriptionForm
              appointmentId={appointment.id}
              initial={appointment.prescription}
              onDone={() => setShowPrescription(false)}
              onCancel={() => setShowPrescription(false)}
            />
          ) : (
            <div className="space-y-3">
              {appointment.prescription ? (
                <PrescriptionSummary prescription={appointment.prescription} />
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {appointment.prescription
                    ? "Need to change a medicine or add advice?"
                    : "Write a digital prescription for the patient, if needed."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPrescription(true)}
                >
                  <Pill className="h-3.5 w-3.5" aria-hidden="true" />
                  {appointment.prescription
                    ? "Revise prescription"
                    : "Issue prescription"}
                </Button>
              </div>
            </div>
          )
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
            . This booking is kept for your records.
          </p>
        ) : null}

        {hasClinicalRecord ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              The patient can also download these notes from their dashboard.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleDownload()}
              disabled={downloading}
            >
              {downloading ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {downloading ? "Preparing PDF..." : "Download notes (PDF)"}
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

/** Operator queue of booked patients with consultation actions. */
export function PatientQueue() {
  const [scope, setScope] = useState<AppointmentScope>("upcoming");
  const [page, setPage] = useState(1);

  const appointmentsQuery = useQuery({
    queryKey: ["appointments", "operator", scope, page],
    queryFn: () => appointmentsApi.list({ scope, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const appointments = appointmentsQuery.data?.appointments ?? [];
  const meta = appointmentsQuery.data?.meta;
  const from = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const to = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  function selectScope(nextScope: AppointmentScope) {
    setScope(nextScope);
    setPage(1);
  }

  const missingProfile =
    appointmentsQuery.isError &&
    appointmentsQuery.error instanceof ApiError &&
    appointmentsQuery.error.code === "DOCTOR_PROFILE_NOT_FOUND";

  return (
    <section id="queue" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          My Patients Queue
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Review patient symptoms, mark attendance, update consultation
          progress, issue prescriptions and share downloadable notes.
        </p>
      </div>

      <div
        className="inline-flex flex-wrap rounded-lg border border-border bg-muted/50 p-1"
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
          aria-label="Loading your patient queue"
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
      ) : missingProfile ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <Stethoscope className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Set up your doctor profile to start seeing patients
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Your patient queue appears here after your doctor profile is
                  created, approved and published with consultation slots.
                </p>
              </div>
            </div>
            <a
              href="#profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Set up profile
            </a>
          </CardContent>
        </Card>
      ) : appointmentsQuery.isError ? (
        <ErrorState
          title="Could not load your patient queue"
          message={appointmentsQuery.error.message}
          onRetry={() => void appointmentsQuery.refetch()}
        />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={emptyTitle(scope)}
          description={emptyDescription(scope)}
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
              <QueueAppointmentCard
                key={appointment.id}
                appointment={appointment}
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
                <span className="font-medium text-foreground">
                  {meta.total}
                </span>{" "}
                {meta.total === 1 ? "appointment" : "appointments"}
              </p>
              {meta.totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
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
  );
}
