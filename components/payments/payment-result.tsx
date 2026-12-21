"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building,
  CalendarCheck,
  CircleCheck,
  CircleExclamationPoint,
  CircleX,
  Clock,
  Download,
  Info,
  LoaderCircle,
  LogIn,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentModeLabels, dashboardPathFor } from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDate,
  formatTime,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { paymentsApi } from "@/lib/payments-api";
import { cn } from "@/lib/utils";
import type { PublicPayment } from "@/types/payments";

interface PaymentResultProps {
  /** Payment id passed by the backend after a gateway redirect. */
  paymentId: string;
  /** Error code from the backend, e.g. "invalid_callback" or "processing_error". */
  errorReason: string;
}

/** While a payment is pending, patients' pages re-check the status automatically. */
const PENDING_REFRESH_MS = 5000;

const CALLBACK_ERRORS: Record<string, { title: string; message: string }> = {
  invalid_callback: {
    title: "We could not verify that payment response",
    message:
      "The payment provider returned an incomplete or unrecognised response, so no payment was confirmed. If you think money left your account, contact support with the time of your payment and any reference shown by your bank or mobile wallet.",
  },
  processing_error: {
    title: "Something went wrong while confirming your payment",
    message:
      "We hit an unexpected problem while processing the payment response. Please check your payment history in a moment — if the payment went through, it will appear there with its receipt.",
  },
};

const MISSING_REFERENCE = {
  title: "No payment reference was provided",
  message:
    "This page opens automatically after you return from the secure payment gateway. Open your dashboard to review your appointments and payment history.",
};

type ToneName = "success" | "warning" | "danger" | "neutral";

const TONES: Record<
  ToneName,
  { card: string; header: string; iconWrap: string; eyebrow: string }
> = {
  success: {
    card: "border-emerald-200 dark:border-emerald-900/60",
    header:
      "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/30",
    iconWrap:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
    eyebrow: "text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    card: "border-amber-200 dark:border-amber-900/60",
    header:
      "border-amber-100 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/30",
    iconWrap:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300",
    eyebrow: "text-amber-700 dark:text-amber-300",
  },
  danger: {
    card: "border-destructive/30",
    header: "border-destructive/20 bg-destructive/5",
    iconWrap: "bg-destructive/10 text-destructive",
    eyebrow: "text-destructive",
  },
  neutral: {
    card: "border-border",
    header: "border-border bg-muted/50",
    iconWrap: "bg-secondary text-secondary-foreground",
    eyebrow: "text-muted-foreground",
  },
};

function buildResultPath(paymentId: string, errorReason: string): string {
  const params = new URLSearchParams();
  if (paymentId) params.set("paymentId", paymentId);
  if (errorReason) params.set("error", errorReason);
  const query = params.toString();
  return query ? `/payment/result?${query}` : "/payment/result";
}

function ResultSkeleton({ label }: { label: string }) {
  return (
    <Card role="status" aria-label={label}>
      <div className="space-y-5 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-64 max-w-full" />
            <Skeleton className="h-4 w-full max-w-md" />
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          {label}
        </p>
      </div>
    </Card>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium text-foreground sm:text-right">
        {children}
      </dd>
    </div>
  );
}

function PaymentDetails({
  payment,
  isAdmin,
}: {
  payment: PublicPayment;
  isAdmin: boolean;
}) {
  const appointment = payment.appointment;
  const doctor = appointment.doctor;
  const isPaid = payment.status === "paid";
  const ModeIcon = appointment.mode === "online" ? Video : Building;

  return (
    <div className="rounded-lg border border-border px-4">
      <dl className="divide-y divide-border">
        <DetailRow label="Payment status">
          <PaymentStatusBadge status={payment.status} />
        </DetailRow>

        {isAdmin && payment.patient ? (
          <DetailRow label="Patient">
            <span className="block">{payment.patient.name}</span>
            <span className="block break-all text-xs font-normal text-muted-foreground">
              {payment.patient.email}
            </span>
          </DetailRow>
        ) : null}

        <DetailRow label="Doctor">
          <span className="block">{doctor.name}</span>
          <span className="block text-xs font-normal text-muted-foreground">
            {doctor.specialization} · {doctor.department.name}
          </span>
        </DetailRow>

        <DetailRow label="Appointment date">
          {formatSlotDate(appointment.date)}
        </DetailRow>

        <DetailRow label="Time (Bangladesh time)">
          {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
        </DetailRow>

        <DetailRow label="Consultation type">
          <span className="inline-flex items-center gap-1.5">
            <ModeIcon className="h-4 w-4 text-primary" aria-hidden="true" />
            {appointmentModeLabels[appointment.mode]}
          </span>
        </DetailRow>

        <DetailRow label="Transaction ID">
          <span className="break-all font-mono text-xs sm:text-sm">
            {payment.tranId}
          </span>
        </DetailRow>

        <DetailRow label="Initiated on">
          {formatDateTime(payment.createdAt)} (Bangladesh time)
        </DetailRow>

        {isPaid ? (
          <>
            <DetailRow label="Receipt number">
              <span className="font-mono">{payment.receiptNumber ?? "-"}</span>
            </DetailRow>
            <DetailRow label="Paid on">
              {formatDateTime(payment.paidAt ?? payment.updatedAt)} (Bangladesh
              time)
            </DetailRow>
            <DetailRow label="Payment method">
              {payment.paymentMethod ?? "Not specified by the gateway"}
            </DetailRow>
          </>
        ) : null}
      </dl>
    </div>
  );
}

function AdminOversightNotice() {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-primary/25 bg-accent px-3.5 py-3 text-sm">
      <ShieldCheck
        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
        aria-hidden="true"
      />
      <p className="text-muted-foreground">
        <span className="font-semibold text-foreground">
          Administrator oversight view.{" "}
        </span>
        This payment is shown for financial oversight only, and this access has
        been recorded in the audit log. Payment screens never include clinical
        information.
      </p>
    </div>
  );
}

/**
 * Result of returning from the SSLCommerz hosted checkout. The payment status
 * is always read from our own API (never from URL parameters), so the page is
 * safe to refresh and shows the same result for the patient and for admins
 * doing financial oversight.
 */
export function PaymentResult({ paymentId, errorReason }: PaymentResultProps) {
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [downloading, setDownloading] = useState(false);

  const isAdmin = user?.role === "admin";
  const canViewPayment = Boolean(
    user && user.role !== "operator" && paymentId && !errorReason
  );

  const paymentQuery = useQuery({
    queryKey: ["payments", "detail", user?.id ?? "guest", paymentId],
    queryFn: () => paymentsApi.get(paymentId),
    enabled: canViewPayment,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "pending" && !isAdmin
        ? PENDING_REFRESH_MS
        : false,
  });

  async function handleDownload() {
    const payment = paymentQuery.data;
    if (!payment || downloading) return;
    setDownloading(true);
    try {
      await paymentsApi.downloadReceipt(payment.id);
      toast.success("Receipt downloaded", {
        description: payment.receiptNumber
          ? `Receipt ${payment.receiptNumber} was saved to your device.`
          : "The receipt PDF was saved to your device.",
      });
    } catch (error) {
      toast.error(getFormErrorDetails(error).message);
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 409)
      ) {
        // The payment may have changed since it was loaded.
        void queryClient.invalidateQueries({ queryKey: ["payments"] });
      }
    } finally {
      setDownloading(false);
    }
  }

  // ---- 1. Still checking who is logged in -------------------------------
  if (authLoading) {
    return <ResultSkeleton label="Checking your session..." />;
  }

  // ---- 2. Gateway redirect arrived with an error or without a reference --
  if (!paymentId || errorReason) {
    const info =
      CALLBACK_ERRORS[errorReason] ?? (paymentId ? null : MISSING_REFERENCE) ??
      CALLBACK_ERRORS.processing_error;
    return (
      <Card className="border-amber-200 dark:border-amber-900/60">
        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
              <CircleExclamationPoint
                className="h-6 w-6"
                aria-hidden="true"
              />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {info.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {info.message}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={user ? dashboardPathFor(user.role) : "/login"}
              className={buttonVariants()}
            >
              {user ? (
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              )}
              {user ? "Go to my dashboard" : "Log in"}
            </Link>
            <Link
              href="/contact"
              className={buttonVariants({ variant: "outline" })}
            >
              Contact support
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // ---- 3. Not logged in: prompt to log in with the paying account --------
  if (!user) {
    const nextPath = buildResultPath(paymentId, errorReason);
    return (
      <Card>
        <div className="space-y-5 p-6 text-center sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Log in to see your payment result
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
              For your privacy, payment details and receipts are only shown to
              the account that made the payment. Log in with the same account
              you used to book the appointment.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className={buttonVariants()}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Log in
            </Link>
            <Link
              href={`/register?next=${encodeURIComponent(nextPath)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Create an account
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // ---- 4. Operators have no access to patient payments --------------------
  if (user.role === "operator") {
    return (
      <Card>
        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Payment results are private to patients
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Doctor and clinic accounts cannot view patient payments or
                receipts. If this is your own consultation, log in with the
                patient account you used to book it.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/operator" className={buttonVariants()}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to operator dashboard
            </Link>
            <Link
              href="/contact"
              className={buttonVariants({ variant: "outline" })}
            >
              Contact support
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  // ---- 5. Loading the payment from our API --------------------------------
  if (paymentQuery.isPending) {
    return <ResultSkeleton label="Loading your payment details..." />;
  }

  const homeHref = isAdmin ? "/dashboard/admin" : "/dashboard/patient#payments";
  const homeLabel = isAdmin ? "Back to admin dashboard" : "View payment history";

  if (paymentQuery.isError) {
    const notFound =
      paymentQuery.error instanceof ApiError && paymentQuery.error.status === 404;
    return (
      <div className="space-y-4">
        <ErrorState
          title={notFound ? "Payment not found" : "Could not load this payment"}
          message={
            notFound
              ? "We could not find this payment in your account. Make sure you are logged in with the account that made the payment, then try again."
              : paymentQuery.error.message
          }
          onRetry={notFound ? undefined : () => void paymentQuery.refetch()}
          action={
            <Link
              href={homeHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {homeLabel}
            </Link>
          }
        />
        <p className="text-center text-sm text-muted-foreground">
          Need help?{" "}
          <Link href="/contact" className="font-medium text-primary hover:underline">
            Contact support
          </Link>{" "}
          with your transaction details.
        </p>
      </div>
    );
  }

  const payment = paymentQuery.data;

  // ---- 6. Result by payment status ----------------------------------------
  const appointment = payment.appointment;
  const isPaid = payment.status === "paid";
  const isPending = payment.status === "pending";
  const appointmentConfirmed =
    appointment.status === "confirmed" ||
    appointment.status === "in-progress" ||
    appointment.status === "completed";

  let tone: ToneName = "neutral";
  let eyebrow = "";
  let title = "";
  let description = "";
  let icon: ReactNode = <CircleX className="h-6 w-6" aria-hidden="true" />;

  if (isPaid) {
    tone = "success";
    eyebrow = "Payment confirmed";
    title = "Payment successful";
    description =
      "Your payment was verified and your appointment is confirmed. Your receipt is ready to download.";
    icon = <CircleCheck className="h-6 w-6" aria-hidden="true" />;
  } else if (isPending) {
    tone = "warning";
    eyebrow = "Awaiting confirmation";
    title = "Confirming your payment";
    description =
      "We are waiting for the payment gateway to confirm this payment. You do not need to pay again on this page.";
    icon = (
      <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
    );
  } else if (payment.status === "failed") {
    tone = "danger";
    eyebrow = "Payment not completed";
    title = "Payment failed";
    description = appointmentConfirmed
      ? "This payment attempt did not go through. Your appointment is already confirmed through another payment, so no further action is needed."
      : "Your payment was not completed, so your appointment was not confirmed. Any held slot has been released and can be booked again.";
  } else {
    tone = "neutral";
    eyebrow = "Payment not completed";
    title = "Payment cancelled";
    description = appointmentConfirmed
      ? "You cancelled this payment attempt. Your appointment is already confirmed through another payment, so no further action is needed."
      : "You cancelled the payment before it was completed. Your appointment was not confirmed and the slot has been released.";
  }

  const styles = TONES[tone];

  return (
    <Card className={cn("overflow-hidden", styles.card)}>
      <div className={cn("border-b px-5 py-6 sm:px-7", styles.header)}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                styles.iconWrap
              )}
            >
              {icon}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-xs font-semibold uppercase tracking-wide",
                  styles.eyebrow
                )}
              >
                {eyebrow}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
          <div className="shrink-0 border-t border-border/70 pt-4 sm:border-0 sm:pt-0 sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {isPaid ? "Amount paid" : "Amount"}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground">
              {formatCurrency(payment.amount)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-7">
        {isAdmin ? <AdminOversightNotice /> : null}

        {isPaid ? (
          <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <ReceiptText
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Receipt {payment.receiptNumber}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  PDF receipt with your payment and appointment details. It
                  never includes symptoms, consultation notes or prescriptions.
                </p>
              </div>
            </div>
            <Button
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="shrink-0"
            >
              {downloading ? (
                <LoaderCircle
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              {downloading ? "Downloading..." : "Download receipt"}
            </Button>
          </div>
        ) : null}

        {isPending ? (
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              If you have just finished paying on the gateway page, confirmation
              usually arrives within seconds. Your slot stays held until the
              payment is confirmed or the payment window expires. You can leave
              this page — we confirm the payment automatically when the gateway
              notifies us.
            </span>
          </p>
        ) : null}

        {!isPaid && !isPending ? (
          <>
            {payment.failureReason ? (
              <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-3 text-sm text-muted-foreground">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-medium text-foreground">
                    What happened:{" "}
                  </span>
                  {payment.failureReason}
                </span>
              </p>
            ) : null}
            {!isAdmin ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                If you notice a charge on your account from this attempt, please{" "}
                <Link
                  href="/contact"
                  className="font-medium text-primary hover:underline"
                >
                  contact support
                </Link>{" "}
                with transaction ID{" "}
                <span className="break-all font-mono text-xs text-foreground">
                  {payment.tranId}
                </span>{" "}
                and we will look into it.
              </p>
            ) : null}
          </>
        ) : null}

        <PaymentDetails payment={payment} isAdmin={isAdmin} />

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <Link
                href="/dashboard/admin"
                className={buttonVariants({ variant: "outline" })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to admin dashboard
              </Link>
            ) : null}

            {isPending ? (
              <Button
                variant="outline"
                onClick={() => void paymentQuery.refetch()}
                disabled={paymentQuery.isFetching}
              >
                {paymentQuery.isFetching ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                {paymentQuery.isFetching ? "Checking..." : "Check again"}
              </Button>
            ) : null}

            {!isAdmin && isPaid ? (
              <>
                <Link
                  href="/dashboard/patient#appointments"
                  className={buttonVariants({ variant: "outline" })}
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  Go to my appointments
                </Link>
                <Link
                  href="/dashboard/patient#payments"
                  className={buttonVariants({ variant: "ghost" })}
                >
                  <ReceiptText className="h-4 w-4" aria-hidden="true" />
                  Payment history
                </Link>
              </>
            ) : null}

            {!isAdmin && isPending ? (
              <Link
                href="/dashboard/patient#appointments"
                className={buttonVariants({ variant: "ghost" })}
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                Go to my appointments
              </Link>
            ) : null}

            {!isAdmin && !isPaid && !isPending ? (
              appointmentConfirmed ? (
                <>
                  <Link
                    href="/dashboard/patient#appointments"
                    className={buttonVariants()}
                  >
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                    Go to my appointments
                  </Link>
                  <Link
                    href="/dashboard/patient#payments"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <ReceiptText className="h-4 w-4" aria-hidden="true" />
                    View payment history
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/specialists" className={buttonVariants()}>
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    Book another appointment
                  </Link>
                  <Link
                    href="/dashboard/patient#payments"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <ReceiptText className="h-4 w-4" aria-hidden="true" />
                    View payment history
                  </Link>
                </>
              )
            ) : null}
          </div>

          {isPending && !isAdmin ? (
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Refreshes automatically every 5 seconds
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
