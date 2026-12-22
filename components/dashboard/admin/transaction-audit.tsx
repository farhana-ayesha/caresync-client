"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Download,
  Eye,
  EyeOff,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ListPagination } from "@/components/dashboard/admin/list-pagination";
import { PaymentStatusBadge } from "@/components/payments/payment-status-badge";
import { RoleBadge } from "@/components/role-badge";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input, Label, Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api";
import { adminApi } from "@/lib/admin-api";
import {
  formatCurrency,
  formatDateTime,
  formatSlotDateShort,
  formatTime,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { paymentsApi } from "@/lib/payments-api";
import { cn } from "@/lib/utils";
import type { AdminAuditLogEntry, AdminPaymentRecord } from "@/types/admin";
import type { PaymentStatus, PublicPayment } from "@/types/payments";

const PAGE_SIZE = 5;
const AUDIT_PAGE_SIZE = 8;
const CARD_SKELETON_KEYS = ["one", "two", "three"];
const AUDIT_SKELETON_KEYS = ["one", "two", "three", "four"];

type StatusFilter = "all" | PaymentStatus;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

const EMPTY_TITLES: Record<StatusFilter, string> = {
  all: "No transactions yet",
  paid: "No paid transactions",
  pending: "No pending transactions",
  failed: "No failed transactions",
  cancelled: "No cancelled transactions",
};

const ACTION_META: Record<
  string,
  { label: string; variant: BadgeProps["variant"] }
> = {
  "payment.viewed": { label: "Payment viewed", variant: "info" },
  "payment.receipt.downloaded": { label: "Receipt downloaded", variant: "info" },
  "doctor.verification.approved": { label: "Doctor approved", variant: "success" },
  "doctor.verification.rejected": { label: "Doctor rejected", variant: "danger" },
  "doctor.badge.updated": { label: "Badge updated", variant: "outline" },
  "user.suspended": { label: "Account suspended", variant: "warning" },
  "user.reactivated": { label: "Account reactivated", variant: "success" },
  "user.role.updated": { label: "Role changed", variant: "default" },
};

/** Short human-readable summary built from an audit entry's metadata. */
function auditSummary(log: AdminAuditLogEntry): string {
  const metadata = log.metadata;
  const text = (key: string): string | null => {
    const value = metadata[key];
    return typeof value === "string" && value.trim() ? value : null;
  };
  const parts: (string | null)[] = [];

  switch (log.action) {
    case "payment.viewed":
    case "payment.receipt.downloaded": {
      const tranId = text("tranId");
      const receiptNumber = text("receiptNumber");
      const status = text("status");
      if (tranId) parts.push(`Transaction ${tranId}`);
      if (receiptNumber) parts.push(`Receipt ${receiptNumber}`);
      if (status) parts.push(`Status: ${status}`);
      if (parts.length === 0) parts.push(`Payment ${log.entityId}`);
      break;
    }
    case "doctor.verification.approved":
    case "doctor.verification.rejected": {
      const name = text("doctorName");
      const license = text("licenseNumber");
      const previous = text("previousStatus");
      const note = text("note");
      if (name) parts.push(name);
      if (license) parts.push(`BMDC ${license}`);
      if (previous) parts.push(`was ${previous}`);
      if (note) parts.push(`Note: ${note}`);
      break;
    }
    case "doctor.badge.updated": {
      const name = text("doctorName");
      if (name) parts.push(name);
      parts.push(
        metadata.verifiedBadge === true
          ? "Verification badge enabled"
          : "Verification badge removed"
      );
      break;
    }
    case "user.suspended":
    case "user.reactivated": {
      const email = text("targetEmail");
      const role = text("targetRole");
      const reason = text("reason");
      if (email) parts.push(email);
      if (role) parts.push(`Role: ${role}`);
      if (reason) parts.push(`Reason: ${reason}`);
      break;
    }
    case "user.role.updated": {
      const email = text("targetEmail");
      const previous = text("previousRole");
      const role = text("role");
      if (email) parts.push(email);
      if (previous && role) parts.push(`${previous} → ${role}`);
      break;
    }
    default:
      parts.push(`${log.entityType} ${log.entityId}`);
  }

  return parts.filter((part): part is string => Boolean(part)).join(" · ");
}

/** One payment record with audited detail view and receipt download. */
function PaymentCard({ payment }: { payment: AdminPaymentRecord }) {
  const queryClient = useQueryClient();
  const [detail, setDetail] = useState<PublicPayment | null>(null);
  const [open, setOpen] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const appointment = payment.appointment;
  const doctor = appointment.doctor;
  const isPaid = payment.status === "paid";

  const detailMutation = useMutation({
    mutationFn: () => paymentsApi.get(payment.id),
    onSuccess: (data) => {
      setDetail(data);
      setDetailError(null);
      setOpen(true);
      // Viewing a payment writes an audit entry, so refresh the trail.
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit"] });
    },
    onError: (error) => {
      const message = getFormErrorDetails(error).message;
      setDetailError(message);
      toast.error(message);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: ["admin", "payments"] });
      }
    },
  });

  async function handleDownload() {
    setDownloading(true);
    try {
      await paymentsApi.downloadReceipt(payment.id);
      toast.success("Receipt downloaded", {
        description: payment.receiptNumber
          ? `Receipt ${payment.receiptNumber} was saved to your device.`
          : "The receipt PDF was saved to your device.",
      });
      // Receipt downloads are audited on the server.
      void queryClient.invalidateQueries({ queryKey: ["admin", "audit"] });
    } catch (error) {
      toast.error(getFormErrorDetails(error).message);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: ["admin", "payments"] });
      }
    } finally {
      setDownloading(false);
    }
  }

  const detailRows: { label: string; value: string }[] = detail
    ? [
        { label: "Payment ID", value: detail.id },
        { label: "Transaction ID", value: detail.tranId },
        {
          label: "Gateway status",
          value: detail.gatewayStatus ?? "Not recorded",
        },
        {
          label: "Bank transaction ID",
          value: detail.bankTranId ?? "Not recorded",
        },
        { label: "Validation ID", value: detail.valId ?? "Not recorded" },
        {
          label: "Payment method",
          value: detail.paymentMethod ?? "Not recorded",
        },
        {
          label: "Receipt number",
          value: detail.receiptNumber ?? "Not issued",
        },
        {
          label: "Paid at",
          value: detail.paidAt ? formatDateTime(detail.paidAt) : "Not paid",
        },
        { label: "Booking reference", value: detail.appointment.id },
        { label: "Appointment status", value: detail.appointment.status },
        {
          label: "Patient",
          value: `${detail.patient?.name ?? payment.patient.name} (${detail.patient?.email ?? payment.patient.email})`,
        },
        {
          label: "Clinic",
          value: `${doctor.clinicName}, ${doctor.clinicAddress}, ${doctor.city}${doctor.area ? `, ${doctor.area}` : ""}`,
        },
      ]
    : [];

  const pending = detailMutation.isPending;

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-all font-mono text-sm font-semibold text-foreground">
              {payment.tranId}
            </h3>
            <PaymentStatusBadge status={payment.status} />
            {payment.receiptNumber ? (
              <Badge variant="outline">Receipt {payment.receiptNumber}</Badge>
            ) : null}
          </div>
          <p className="break-all text-sm text-foreground">
            <span className="font-medium">Patient:</span>{" "}
            {payment.patient.name}{" "}
            <span className="text-muted-foreground">
              ({payment.patient.email})
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Doctor:</span>{" "}
            {doctor.name} · {doctor.specialization} · {doctor.department.name}
          </p>
          <p className="text-xs text-muted-foreground">
            Appointment {formatSlotDateShort(appointment.date)} ·{" "}
            {formatTime(appointment.startTime)} –{" "}
            {formatTime(appointment.endTime)} ·{" "}
            {payment.paymentMethod ?? "Method not recorded"} · Initiated{" "}
            {formatDateTime(payment.createdAt)}
          </p>
        </div>

        <div className="shrink-0 border-t border-border pt-3 lg:border-0 lg:pt-0 lg:text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Amount
          </p>
          <p className="mt-0.5 text-lg font-bold text-foreground">
            {formatCurrency(payment.amount)}
          </p>
          {payment.paidAt ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Paid {formatDateTime(payment.paidAt)}
            </p>
          ) : null}
        </div>
      </div>

      {detailError ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
        >
          {detailError}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          Viewing transaction details and downloading receipts are recorded in
          the audit trail.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (open) setOpen(false);
              else detailMutation.mutate();
            }}
            disabled={pending}
          >
            {pending ? (
              <LoaderCircle
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : open ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {pending
              ? "Loading details..."
              : open
                ? "Hide details"
                : detail
                  ? "View details again"
                  : "View details"}
          </Button>

          {isPaid ? (
            <Button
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
              {downloading ? "Downloading..." : "Download receipt"}
            </Button>
          ) : null}
        </div>
      </div>

      {open && detail ? (
        <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
          <p className="text-sm font-semibold text-foreground">
            Transaction details
          </p>
          <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
            {detailRows.map((row) => (
              <div key={row.label} className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {row.label}
                </dt>
                <dd className="mt-0.5 break-words text-foreground">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          {detail.failureReason ? (
            <p className="mt-3 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground">
              <span className="font-medium">Failure reason: </span>
              {detail.failureReason}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/** Newest audit-log entries: payment views, receipts and admin actions. */
function AuditTrail() {
  const [page, setPage] = useState(1);

  const auditQuery = useQuery({
    queryKey: ["admin", "audit", page],
    queryFn: () => adminApi.listAuditLogs({ page, limit: AUDIT_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const logs = auditQuery.data?.logs ?? [];
  const meta = auditQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Recent oversight activity
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Payment views, receipt downloads, verifications and account actions
            are recorded here, newest first.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void auditQuery.refetch()}
          disabled={auditQuery.isFetching}
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5",
              auditQuery.isFetching && "animate-spin"
            )}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {auditQuery.isPending ? (
        <Card role="status" aria-label="Loading audit trail">
          <CardContent className="space-y-4 p-5" aria-hidden="true">
            {AUDIT_SKELETON_KEYS.map((key) => (
              <div key={key} className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : auditQuery.isError ? (
        <ErrorState
          title="Could not load the audit trail"
          message={auditQuery.error.message}
          onRetry={() => void auditQuery.refetch()}
        />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No oversight activity yet"
          description="Viewing a transaction, downloading a receipt or reviewing a doctor profile will be recorded here."
        />
      ) : (
        <>
          <Card>
            <ul
              className={cn(
                "divide-y divide-border transition-opacity",
                auditQuery.isFetching && "opacity-60"
              )}
              aria-busy={auditQuery.isFetching}
            >
              {logs.map((log) => {
                const action = ACTION_META[log.action] ?? {
                  label: log.action,
                  variant: "outline" as const,
                };
                const summary = auditSummary(log);
                return (
                  <li
                    key={log.id}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={action.variant}>{action.label}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                      {summary ? (
                        <p className="break-words text-sm text-foreground">
                          {summary}
                        </p>
                      ) : null}
                      <p className="break-all text-xs text-muted-foreground">
                        {log.actor
                          ? `${log.actor.name} (${log.actor.email})`
                          : "Deleted account"}
                        {log.ip ? ` · IP ${log.ip}` : ""}
                      </p>
                    </div>
                    <RoleBadge role={log.actorRole} />
                  </li>
                );
              })}
            </ul>
          </Card>

          {meta ? (
            <ListPagination
              meta={meta}
              onPageChange={setPage}
              isFetching={auditQuery.isFetching}
              itemNoun={["audit entry", "audit entries"]}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

/** Admin transaction oversight: every payment plus the recent audit trail. */
export function TransactionAudit() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);
  const searchText = debouncedSearch.trim();

  const paymentsQuery = useQuery({
    queryKey: ["admin", "payments", statusFilter, searchText, page],
    queryFn: () =>
      adminApi.listPayments({
        status: statusFilter === "all" ? undefined : statusFilter,
        q: searchText || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const payments = paymentsQuery.data?.payments ?? [];
  const meta = paymentsQuery.data?.meta;
  const hasFilters = statusFilter !== "all" || searchText.length > 0;

  function clearFilters() {
    setStatusFilter("all");
    setSearch("");
    setPage(1);
  }

  return (
    <section id="audit" className="scroll-mt-24 space-y-8">
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Transaction Audit
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review every payment record with non-clinical details, inspect
            gateway data and download receipts for financial oversight.
          </p>
        </div>

        <Card>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-[1fr_12rem]">
            <div className="relative">
              <Label htmlFor="admin-payment-search" className="sr-only">
                Search transactions
              </Label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-payment-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Transaction ID or receipt number"
                className="pl-9"
              />
            </div>
            <div>
              <Label htmlFor="admin-payment-status" className="sr-only">
                Filter transactions by status
              </Label>
              <Select
                id="admin-payment-status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        {paymentsQuery.isPending ? (
          <div
            className="space-y-4"
            role="status"
            aria-label="Loading transactions"
          >
            {CARD_SKELETON_KEYS.map((key) => (
              <Card key={key} aria-hidden="true">
                <CardContent className="space-y-3 p-5">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : paymentsQuery.isError ? (
          <ErrorState
            title="Could not load transactions"
            message={paymentsQuery.error.message}
            onRetry={() => void paymentsQuery.refetch()}
          />
        ) : payments.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={hasFilters ? "No transactions match these filters" : EMPTY_TITLES.all}
            description={
              statusFilter === "all" && !searchText
                ? "When patients start a payment for a consultation, the transaction will appear here for audit."
                : "Try another status or search term to find the transaction you are looking for."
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
                paymentsQuery.isFetching && "opacity-60"
              )}
              aria-busy={paymentsQuery.isFetching}
            >
              {payments.map((payment) => (
                <PaymentCard key={payment.id} payment={payment} />
              ))}
            </div>

            {meta ? (
              <ListPagination
                meta={meta}
                onPageChange={setPage}
                isFetching={paymentsQuery.isFetching}
                itemNoun={["transaction", "transactions"]}
              />
            ) : null}
          </>
        )}
      </div>

      <div className="border-t border-border pt-6">
        <AuditTrail />
      </div>
    </section>
  );
}
