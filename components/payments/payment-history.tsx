"use client";

import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Building,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Info,
  LoaderCircle,
  Search,
  Stethoscope,
  Video,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Label, Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentModeLabels } from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDateShort,
  formatTime,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { paymentsApi } from "@/lib/payments-api";
import { cn } from "@/lib/utils";
import type { PaymentStatus, PublicPayment } from "@/types/payments";

const PAGE_SIZE = 5;
const CARD_SKELETON_KEYS = ["one", "two", "three"];

type StatusFilter = "all" | PaymentStatus;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

const EMPTY_TITLES: Record<StatusFilter, string> = {
  all: "No payments yet",
  paid: "No paid payments",
  pending: "No pending payments",
  failed: "No failed payments",
  cancelled: "No cancelled payments",
};

interface PaymentCardProps {
  payment: PublicPayment;
  downloading: boolean;
  onDownload: () => void;
}

function PaymentCard({ payment, downloading, onDownload }: PaymentCardProps) {
  const appointment = payment.appointment;
  const doctor = appointment.doctor;
  const isPaid = payment.status === "paid";
  const isPending = payment.status === "pending";
  const isUnsuccessful =
    payment.status === "failed" || payment.status === "cancelled";

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            {isPaid ? (
              <Wallet className="h-5 w-5" aria-hidden="true" />
            ) : (
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {doctor.name}
              </h3>
              <PaymentStatusBadge status={payment.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {doctor.specialization} · {doctor.department.name}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                {formatSlotDateShort(appointment.date)} ·{" "}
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
            <p className="text-xs text-muted-foreground">
              Transaction ID:{" "}
              <span className="font-mono text-foreground">{payment.tranId}</span>
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-border pt-3 text-left sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {isPaid ? "Amount paid" : "Amount"}
          </p>
          <p className="mt-0.5 text-lg font-bold text-foreground">
            {formatCurrency(payment.amount)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Initiated {formatDateTime(payment.createdAt)}
          </p>
        </div>
      </div>

      {isUnsuccessful ? (
        <p className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {payment.status === "cancelled" ? "Cancelled: " : "Not completed: "}
          </span>
          {payment.failureReason ??
            (payment.status === "cancelled"
              ? "The payment was cancelled before it was completed."
              : "The payment could not be completed.")}
          {appointment.status === "cancelled"
            ? " The appointment was not confirmed and the slot was released."
            : ""}
        </p>
      ) : null}

      {isPending ? (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            This payment has not been completed yet. You can continue from{" "}
            <a
              href="#appointments"
              className="font-semibold underline underline-offset-2"
            >
              My Appointments
            </a>{" "}
            while the slot is still held.
          </span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          {isPaid && payment.receiptNumber ? (
            <>
              Receipt{" "}
              <span className="font-mono text-foreground">
                {payment.receiptNumber}
              </span>
              {payment.paidAt
                ? ` · Paid ${formatDateTime(payment.paidAt)}`
                : ""}
            </>
          ) : (
            <>
              Booking ref{" "}
              <span className="font-mono text-foreground">{appointment.id}</span>
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/specialists/${doctor.id}`}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
            View doctor
          </Link>
          {isPaid ? (
            <Button size="sm" onClick={onDownload} disabled={downloading}>
              {downloading ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {downloading ? "Downloading..." : "Download receipt"}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/**
 * The patient's payment history: every checkout attempt, newest first, with
 * receipt downloads for paid consultations.
 */
export function PaymentHistory() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const paymentsQuery = useQuery({
    queryKey: ["payments", "patient", statusFilter, page],
    queryFn: () =>
      paymentsApi.list({
        status: statusFilter === "all" ? undefined : statusFilter,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  async function handleDownload(payment: PublicPayment) {
    setDownloadingId(payment.id);
    try {
      await paymentsApi.downloadReceipt(payment.id);
      toast.success("Receipt downloaded", {
        description: payment.receiptNumber
          ? `Receipt ${payment.receiptNumber} was saved to your device.`
          : "The receipt PDF was saved to your device.",
      });
    } catch (error) {
      toast.error(getFormErrorDetails(error).message);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        // The payment may have changed since the list was loaded.
        void queryClient.invalidateQueries({ queryKey: ["payments"] });
      }
    } finally {
      setDownloadingId(null);
    }
  }

  const payments = paymentsQuery.data?.payments ?? [];
  const meta = paymentsQuery.data?.meta;
  const from = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const to = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  return (
    <section id="payments" className="scroll-mt-24 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Payment History
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review your consultation payments and download PDF receipts for
            confirmed payments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="payment-status-filter" className="sr-only">
            Filter payments by status
          </Label>
          <Select
            id="payment-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as StatusFilter);
              setPage(1);
            }}
            className="w-44"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {paymentsQuery.isPending ? (
        <div
          className="space-y-4"
          role="status"
          aria-label="Loading payment history"
        >
          {CARD_SKELETON_KEYS.map((key) => (
            <Card key={key} aria-hidden="true">
              <CardContent className="space-y-4 p-5">
                <div className="flex gap-4">
                  <Skeleton className="h-11 w-11 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : paymentsQuery.isError ? (
        <ErrorState
          title="Could not load your payment history"
          message={paymentsQuery.error.message}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={EMPTY_TITLES[statusFilter]}
          description={
            statusFilter === "all"
              ? "When you pay for a consultation, the transaction and its receipt will appear here."
              : "No payments match this status. Try another filter to see the rest of your payment history."
          }
          action={
            statusFilter === "all" ? (
              <Link href="/specialists" className={buttonVariants()}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Browse Specialists
              </Link>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setStatusFilter("all");
                  setPage(1);
                }}
              >
                Show all payments
              </Button>
            )
          }
        />
      ) : (
        <>
          <div
            className={cn(
              "space-y-4 transition-opacity",
              paymentsQuery.isFetching && "opacity-60"
            )}
            aria-busy={paymentsQuery.isFetching}
          >
            {payments.map((payment) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                downloading={downloadingId === payment.id}
                onDownload={() => void handleDownload(payment)}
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
                {meta.total === 1 ? "payment" : "payments"}
              </p>
              {meta.totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={!meta.hasPrevPage || paymentsQuery.isFetching}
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
                    disabled={!meta.hasNextPage || paymentsQuery.isFetching}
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
