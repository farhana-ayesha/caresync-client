"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  CircleCheck,
  ExternalLink,
  FileCheck2,
  LoaderCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Stethoscope,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ListPagination } from "@/components/dashboard/admin/list-pagination";
import { UserAvatar } from "@/components/user-avatar";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api";
import { adminApi } from "@/lib/admin-api";
import { formatCurrency, formatDate, formatRating } from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import type { AdminDoctorSummary } from "@/types/admin";
import type { VerificationStatus } from "@/types/operator-profile";

const PAGE_SIZE = 5;
const CARD_SKELETON_KEYS = ["one", "two"];

type StatusTab = "all" | VerificationStatus;

const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "incomplete", label: "Incomplete" },
];

const STATUS_META: Record<
  VerificationStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  incomplete: { label: "Incomplete", variant: "outline" },
  pending: { label: "Pending review", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
};

/** Refreshes every admin list affected by a verification or account change. */
function refreshAdminData(queryClient: QueryClient) {
  for (const key of [
    ["admin", "doctors"],
    ["admin", "overview"],
    ["admin", "users"],
    ["admin", "audit"],
  ]) {
    void queryClient.invalidateQueries({ queryKey: key });
  }
}

function isStaleError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 403 || error.status === 404 || error.status === 409)
  );
}

/** One doctor profile with verification, badge and account controls. */
function DoctorCard({ doctor }: { doctor: AdminDoctorSummary }) {
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<"reject" | "suspend" | null>(null);
  const [note, setNote] = useState(doctor.verificationNote ?? "");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const status = STATUS_META[doctor.verificationStatus];
  const isApproved = doctor.verificationStatus === "approved";
  const ownerSuspended = doctor.owner.isSuspended;

  const reviewMutation = useMutation({
    mutationFn: (payload: { action: "approve" | "reject"; note?: string }) =>
      adminApi.reviewDoctor(doctor.id, payload),
    onSuccess: (_updated, variables) => {
      setPanel(null);
      setNoteError(null);
      if (variables.action === "approve") {
        setNote("");
        toast.success("Doctor approved", {
          description: `${doctor.doctorName} is now live in the public catalog with a verification badge.`,
        });
      } else {
        toast.success("Doctor application rejected", {
          description: `${doctor.doctorName} can update and resubmit their profile from their operator dashboard.`,
        });
      }
      refreshAdminData(queryClient);
    },
    onError: (error, variables) => {
      const details = getFormErrorDetails(error);
      if (variables.action === "reject") {
        setNoteError(details.fieldErrors.note ?? details.message);
      }
      toast.error(details.message);
      if (isStaleError(error)) refreshAdminData(queryClient);
    },
  });

  const badgeMutation = useMutation({
    mutationFn: (verifiedBadge: boolean) =>
      adminApi.setBadge(doctor.id, verifiedBadge),
    onSuccess: (_updated, verifiedBadge) => {
      toast.success(
        verifiedBadge
          ? "Verification badge enabled"
          : "Verification badge removed",
        {
          description: `${doctor.doctorName}'s public listing was updated.`,
        }
      );
      refreshAdminData(queryClient);
    },
    onError: (error) => {
      toast.error(getFormErrorDetails(error).message);
      if (isStaleError(error)) refreshAdminData(queryClient);
    },
  });

  const suspensionMutation = useMutation({
    mutationFn: (payload: { suspended: boolean; reason?: string }) =>
      adminApi.setSuspension(doctor.userId, payload),
    onSuccess: (_updated, variables) => {
      setPanel(null);
      setReason("");
      setReasonError(null);
      toast.success(
        variables.suspended ? "Doctor account suspended" : "Doctor account reactivated",
        {
          description: variables.suspended
            ? "The listing is hidden from patients and new bookings are blocked."
            : "Approved listings become visible to patients again.",
        }
      );
      refreshAdminData(queryClient);
    },
    onError: (error, variables) => {
      const details = getFormErrorDetails(error);
      if (variables.suspended === true) {
        setReasonError(details.fieldErrors.reason ?? details.message);
      }
      toast.error(details.message);
      if (isStaleError(error)) refreshAdminData(queryClient);
    },
  });

  function submitReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = note.trim();
    if (trimmed.length < 3) {
      setNoteError("Add a short reason for rejecting this application");
      return;
    }
    if (trimmed.length > 500) {
      setNoteError("Note must be at most 500 characters");
      return;
    }
    setNoteError(null);
    reviewMutation.mutate({ action: "reject", note: trimmed });
  }

  function submitSuspend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setReasonError("Add a short reason for suspending this account");
      return;
    }
    if (trimmed.length > 300) {
      setReasonError("Reason must be at most 300 characters");
      return;
    }
    setReasonError(null);
    suspensionMutation.mutate({ suspended: true, reason: trimmed });
  }

  const reviewPending = reviewMutation.isPending;
  const approving =
    reviewPending && reviewMutation.variables?.action === "approve";
  const rejecting =
    reviewPending && reviewMutation.variables?.action === "reject";
  const badgePending = badgeMutation.isPending;
  const suspensionPending = suspensionMutation.isPending;

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <UserAvatar
            name={doctor.doctorName}
            imageUrl={doctor.owner.profileImage}
            size="md"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {doctor.doctorName}
              </h3>
              <Badge variant={status.variant}>{status.label}</Badge>
              {doctor.verifiedBadge ? (
                <Badge variant="info">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Verified badge
                </Badge>
              ) : null}
              {ownerSuspended ? (
                <Badge variant="danger">Account suspended</Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {doctor.specialization} · {doctor.department.name}
            </p>
            <p className="text-xs text-muted-foreground">
              Owner account:{" "}
              <span className="font-medium text-foreground">
                {doctor.owner.name}
              </span>{" "}
              ({doctor.owner.email})
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-border pt-3 text-left sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </p>
          <p className="mt-0.5 text-lg font-bold text-foreground">
            {formatCurrency(doctor.consultationFee)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Updated {formatDate(doctor.updatedAt)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Qualifications
          </dt>
          <dd className="mt-0.5 text-foreground">{doctor.qualifications}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            BMDC registration
          </dt>
          <dd className="mt-0.5 font-mono text-foreground">
            {doctor.licenseNumber}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Experience
          </dt>
          <dd className="mt-0.5 text-foreground">
            {doctor.experienceYears}{" "}
            {doctor.experienceYears === 1 ? "year" : "years"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Clinic
          </dt>
          <dd className="mt-0.5 text-foreground">
            {doctor.clinicName} · {doctor.clinicAddress}, {doctor.city}
            {doctor.area ? `, ${doctor.area}` : ""}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
        <div className="flex items-start gap-2.5">
          <FileCheck2
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-medium text-foreground">
              License document
            </p>
            {doctor.licenseDocumentUrl ? (
              <a
                href={doctor.licenseDocumentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Open license document
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-0.5 text-sm text-muted-foreground">
                No license document was attached.
              </p>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {doctor.ratingCount > 0
            ? `Rated ${formatRating(doctor.ratingAverage, doctor.ratingCount)} from ${doctor.ratingCount} ${doctor.ratingCount === 1 ? "review" : "reviews"}`
            : "No patient reviews yet"}
        </p>
      </div>

      {doctor.verificationNote ? (
        <p
          className={cn(
            "mt-4 rounded-lg border px-3.5 py-2.5 text-sm text-foreground",
            doctor.verificationStatus === "rejected"
              ? "border-destructive/30 bg-destructive/5"
              : "border-border bg-muted/40"
          )}
        >
          <span className="font-medium">Reviewer note: </span>
          {doctor.verificationNote}
        </p>
      ) : null}

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {!isApproved ? (
            <Button
              size="sm"
              onClick={() => reviewMutation.mutate({ action: "approve" })}
              disabled={reviewPending || ownerSuspended}
            >
              {approving ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {approving ? "Approving..." : "Approve"}
            </Button>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setPanel(panel === "reject" ? null : "reject");
              setNoteError(null);
            }}
            disabled={reviewPending}
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {doctor.verificationStatus === "rejected"
              ? "Update rejection"
              : "Reject"}
          </Button>

          {isApproved ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => badgeMutation.mutate(!doctor.verifiedBadge)}
              disabled={badgePending}
            >
              {badgePending ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : doctor.verifiedBadge ? (
                <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {doctor.verifiedBadge ? "Remove badge" : "Enable badge"}
            </Button>
          ) : null}

          <span
            className="mx-1 hidden h-5 w-px bg-border sm:inline-block"
            aria-hidden="true"
          />

          {ownerSuspended ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => suspensionMutation.mutate({ suspended: false })}
              disabled={suspensionPending}
            >
              {suspensionPending ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {suspensionPending ? "Reactivating..." : "Reactivate account"}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPanel(panel === "suspend" ? null : "suspend");
                setReasonError(null);
              }}
              disabled={suspensionPending}
            >
              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              Suspend account
            </Button>
          )}
        </div>

        {ownerSuspended ? (
          <p className="text-xs text-muted-foreground">
            The owner account is suspended, so this listing is hidden from
            patients and new bookings are blocked. Reactivate the account before
            approving the profile.
          </p>
        ) : null}

        {panel === "reject" ? (
          <form
            onSubmit={submitReject}
            noValidate
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor={`reject-note-${doctor.id}`}>
                Reason for rejection
              </Label>
              <Textarea
                id={`reject-note-${doctor.id}`}
                className="min-h-20"
                maxLength={500}
                placeholder="Explain what needs to be corrected, e.g. the license document is unreadable or the registration number does not match."
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  if (noteError) setNoteError(null);
                }}
                disabled={reviewPending}
                aria-invalid={Boolean(noteError)}
              />
              <FieldError message={noteError ?? undefined} />
              <p className="text-xs text-muted-foreground">
                Shared with the operator on their dashboard. At least 3
                characters.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={reviewPending}
              >
                {rejecting ? (
                  <LoaderCircle
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                {rejecting ? "Rejecting..." : "Confirm rejection"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPanel(null)}
                disabled={reviewPending}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {panel === "suspend" ? (
          <form
            onSubmit={submitSuspend}
            noValidate
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor={`suspend-reason-${doctor.id}`}>
                Reason for suspension
              </Label>
              <Textarea
                id={`suspend-reason-${doctor.id}`}
                className="min-h-20"
                maxLength={300}
                placeholder="Recorded in the audit trail, e.g. repeated no-shows or a credential complaint under investigation."
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (reasonError) setReasonError(null);
                }}
                disabled={suspensionPending}
                aria-invalid={Boolean(reasonError)}
              />
              <FieldError message={reasonError ?? undefined} />
              <p className="text-xs text-muted-foreground">
                Suspending blocks sign-in, hides the doctor listing from
                patients and blocks new bookings until the account is
                reactivated. At least 3 characters.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={suspensionPending}
              >
                {suspensionPending ? (
                  <LoaderCircle
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                {suspensionPending ? "Suspending..." : "Confirm suspension"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPanel(null)}
                disabled={suspensionPending}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </article>
  );
}

/** Admin queue for reviewing doctor applications and managing doctor accounts. */
export function DoctorVerification() {
  const [statusFilter, setStatusFilter] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);
  const searchText = debouncedSearch.trim();

  const doctorsQuery = useQuery({
    queryKey: ["admin", "doctors", statusFilter, searchText, page],
    queryFn: () =>
      adminApi.listDoctors({
        status: statusFilter === "all" ? undefined : statusFilter,
        q: searchText || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const doctors = doctorsQuery.data?.doctors ?? [];
  const meta = doctorsQuery.data?.meta;
  const hasFilters = statusFilter !== "all" || searchText.length > 0;

  function selectTab(next: StatusTab) {
    setStatusFilter(next);
    setPage(1);
  }

  function clearFilters() {
    setStatusFilter("all");
    setSearch("");
    setPage(1);
  }

  const emptyTitle =
    statusFilter === "pending" && !searchText
      ? "No doctor applications waiting for review"
      : "No doctor profiles found";

  return (
    <section id="verification" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Doctor Verification &amp; Management
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Review license documents and credentials, approve or reject listings,
          toggle verification badges and suspend accounts that need attention.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap rounded-lg border border-border bg-muted/50 p-1"
            role="tablist"
            aria-label="Filter doctor profiles by verification status"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectTab(tab.value)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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

          <div className="relative w-full lg:w-72">
            <Label htmlFor="admin-doctor-search" className="sr-only">
              Search doctor profiles
            </Label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-doctor-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Doctor, specialty, BMDC or clinic"
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {doctorsQuery.isPending ? (
        <div
          className="space-y-4"
          role="status"
          aria-label="Loading doctor profiles"
        >
          {CARD_SKELETON_KEYS.map((key) => (
            <Card key={key} aria-hidden="true">
              <CardContent className="space-y-4 p-5">
                <div className="flex gap-3">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : doctorsQuery.isError ? (
        <ErrorState
          title="Could not load doctor profiles"
          message={doctorsQuery.error.message}
          onRetry={() => void doctorsQuery.refetch()}
        />
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={emptyTitle}
          description={
            hasFilters
              ? "No doctor profiles match the current filters. Try another status tab or a different search term."
              : "When operators create their doctor profiles, applications will appear here for review."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div
            className={cn(
              "space-y-4 transition-opacity",
              doctorsQuery.isFetching && "opacity-60"
            )}
            aria-busy={doctorsQuery.isFetching}
          >
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>

          {meta ? (
            <ListPagination
              meta={meta}
              onPageChange={setPage}
              isFetching={doctorsQuery.isFetching}
              itemNoun={["doctor profile", "doctor profiles"]}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
