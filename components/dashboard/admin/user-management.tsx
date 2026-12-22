"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  Check,
  CircleCheck,
  LoaderCircle,
  Search,
  ShieldCheck,
  ShieldOff,
  UserCog,
  UserRound,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { ListPagination } from "@/components/dashboard/admin/list-pagination";
import { RoleBadge } from "@/components/role-badge";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api";
import { adminApi } from "@/lib/admin-api";
import { formatDate } from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import type { AdminUserStatusFilter, AdminUserSummary } from "@/types/admin";
import type { Role } from "@/types/api";

const PAGE_SIZE = 6;
const ROW_SKELETON_KEYS = ["one", "two", "three"];

type RoleFilter = "all" | Role;
type StatusFilter = "all" | AdminUserStatusFilter;

/** Refreshes every admin list affected by a role or suspension change. */
function refreshAdminData(queryClient: QueryClient) {
  for (const key of [
    ["admin", "users"],
    ["admin", "overview"],
    ["admin", "doctors"],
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

/** One account row with role and suspension controls. */
function UserCard({
  account,
  isSelf,
}: {
  account: AdminUserSummary;
  isSelf: boolean;
}) {
  const queryClient = useQueryClient();
  const [panel, setPanel] = useState<"role" | "suspend" | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const protectedAccount = account.role === "admin" || isSelf;
  const isOperatorWithProfile =
    account.role === "operator" && account.hasDoctorProfile;

  const roleMutation = useMutation({
    mutationFn: (role: "user" | "operator") => adminApi.setRole(account.id, role),
    onSuccess: (_updated, role) => {
      setPanel(null);
      toast.success(
        role === "operator"
          ? "Account promoted to operator"
          : "Account changed to patient",
        {
          description:
            role === "operator"
              ? `${account.name} can now set up a doctor profile from the operator dashboard.`
              : `${account.name} no longer has access to the operator dashboard.`,
        }
      );
      refreshAdminData(queryClient);
    },
    onError: (error) => {
      toast.error(getFormErrorDetails(error).message);
      if (error instanceof ApiError && error.status === 409) setPanel(null);
      if (isStaleError(error)) refreshAdminData(queryClient);
    },
  });

  const suspensionMutation = useMutation({
    mutationFn: (payload: { suspended: boolean; reason?: string }) =>
      adminApi.setSuspension(account.id, payload),
    onSuccess: (_updated, variables) => {
      setPanel(null);
      setReason("");
      setReasonError(null);
      toast.success(
        variables.suspended ? "Account suspended" : "Account reactivated",
        {
          description: variables.suspended
            ? account.hasDoctorProfile
              ? `${account.name} can no longer sign in, and their doctor listing is hidden from patients.`
              : `${account.name} can no longer sign in until the account is reactivated.`
            : `${account.name} can sign in again.`,
        }
      );
      refreshAdminData(queryClient);
    },
    onError: (error, variables) => {
      const details = getFormErrorDetails(error);
      if (variables.suspended) {
        setReasonError(details.fieldErrors.reason ?? details.message);
      }
      toast.error(details.message);
      if (isStaleError(error)) refreshAdminData(queryClient);
    },
  });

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

  const rolePending = roleMutation.isPending;
  const suspensionPending = suspensionMutation.isPending;
  const nextRole: "user" | "operator" =
    account.role === "user" ? "operator" : "user";

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex min-w-0 items-start gap-3">
        <UserAvatar
          name={account.name}
          imageUrl={account.profileImage}
          size="md"
        />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {account.name}
            </h3>
            <RoleBadge role={account.role} />
            {account.isSuspended ? (
              <Badge variant="danger">Suspended</Badge>
            ) : (
              <Badge variant="success">Active</Badge>
            )}
            {isSelf ? <Badge variant="outline">You</Badge> : null}
            {account.hasDoctorProfile ? (
              <Badge variant="info">Doctor profile</Badge>
            ) : null}
          </div>
          <p className="break-all text-sm text-muted-foreground">
            {account.email}
          </p>
          <p className="text-xs text-muted-foreground">
            {account.phone ? `${account.phone} · ` : ""}
            Joined {formatDate(account.createdAt)}
            {account.provider === "google" ? " · Google sign-in" : ""}
            {account.isComplianceAdmin ? " · Compliance administrator" : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        {protectedAccount ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Administrator accounts are protected. Roles and suspension cannot
              be changed from this console.
            </span>
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {account.role === "user" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPanel(panel === "role" ? null : "role")}
                  disabled={rolePending || suspensionPending}
                >
                  <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                  Promote to operator
                </Button>
              ) : !isOperatorWithProfile ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPanel(panel === "role" ? null : "role")}
                  disabled={rolePending || suspensionPending}
                >
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Change to patient
                </Button>
              ) : null}

              {account.isSuspended ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    suspensionMutation.mutate({ suspended: false })
                  }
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
                  disabled={suspensionPending || rolePending}
                >
                  <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Suspend account
                </Button>
              )}
            </div>

            {isOperatorWithProfile ? (
              <p className="text-xs text-muted-foreground">
                This operator owns a doctor profile, so their role stays
                Operator. Suspend the account or reject the doctor listing in
                Doctor Verification instead.
              </p>
            ) : null}

            {account.isSuspended ? (
              <p className="text-xs text-muted-foreground">
                Suspended accounts cannot sign in
                {account.hasDoctorProfile
                  ? ", and the doctor listing is hidden from patients and new bookings"
                  : ""}
                . Reactivate the account to restore access.
              </p>
            ) : null}

            {panel === "role" ? (
              <div
                role="alertdialog"
                aria-label="Confirm role change"
                className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-accent/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-sm text-foreground">
                  {nextRole === "operator"
                    ? `Promote ${account.name} to Operator? They will be able to set up a doctor profile, publish consultation slots and manage patient bookings.`
                    : `Change ${account.name} back to Patient? They will lose access to the operator dashboard.`}
                </p>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPanel(null)}
                    disabled={rolePending}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => roleMutation.mutate(nextRole)}
                    disabled={rolePending}
                  >
                    {rolePending ? (
                      <LoaderCircle
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {rolePending
                      ? "Saving..."
                      : nextRole === "operator"
                        ? "Yes, promote"
                        : "Yes, change to patient"}
                  </Button>
                </div>
              </div>
            ) : null}

            {panel === "suspend" ? (
              <form
                onSubmit={submitSuspend}
                noValidate
                className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`suspend-reason-${account.id}`}>
                    Reason for suspension
                  </Label>
                  <Textarea
                    id={`suspend-reason-${account.id}`}
                    className="min-h-20"
                    maxLength={300}
                    placeholder="Recorded in the audit trail, e.g. fraudulent payment activity or repeated policy violations."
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
                    Suspending blocks sign-in immediately
                    {account.hasDoctorProfile
                      ? ", hides the doctor listing from the public catalog and blocks new bookings"
                      : ""}
                    . At least 3 characters.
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
          </>
        )}
      </div>
    </article>
  );
}

/** Admin table of every account with role and suspension management. */
export function UserManagement() {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);
  const searchText = debouncedSearch.trim();

  const usersQuery = useQuery({
    queryKey: ["admin", "users", roleFilter, statusFilter, searchText, page],
    queryFn: () =>
      adminApi.listUsers({
        role: roleFilter === "all" ? undefined : roleFilter,
        status: statusFilter === "all" ? undefined : statusFilter,
        q: searchText || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const accounts = usersQuery.data?.users ?? [];
  const meta = usersQuery.data?.meta;
  const hasFilters =
    roleFilter !== "all" || statusFilter !== "all" || searchText.length > 0;

  function clearFilters() {
    setRoleFilter("all");
    setStatusFilter("all");
    setSearch("");
    setPage(1);
  }

  return (
    <section id="users" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          User &amp; Role Management
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Search accounts, promote patients to operators, return unused
          operator accounts to patients and suspend or reactivate access.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_11rem_11rem]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Label htmlFor="admin-user-search" className="sr-only">
              Search user accounts
            </Label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email"
              className="pl-9"
            />
          </div>

          <div>
            <Label htmlFor="admin-user-role" className="sr-only">
              Filter by role
            </Label>
            <Select
              id="admin-user-role"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value as RoleFilter);
                setPage(1);
              }}
            >
              <option value="all">All roles</option>
              <option value="user">Patients</option>
              <option value="operator">Operators</option>
              <option value="admin">Admins</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="admin-user-status" className="sr-only">
              Filter by account status
            </Label>
            <Select
              id="admin-user-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
            >
              <option value="all">All account statuses</option>
              <option value="active">Active accounts</option>
              <option value="suspended">Suspended accounts</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {usersQuery.isPending ? (
        <div
          className="space-y-4"
          role="status"
          aria-label="Loading user accounts"
        >
          {ROW_SKELETON_KEYS.map((key) => (
            <Card key={key} aria-hidden="true">
              <CardContent className="space-y-4 p-5">
                <div className="flex gap-3">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
                <Skeleton className="h-8 w-56" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : usersQuery.isError ? (
        <ErrorState
          title="Could not load user accounts"
          message={usersQuery.error.message}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No user accounts found"
          description={
            hasFilters
              ? "No accounts match the current search and filters. Try clearing them to see every account."
              : "Registered patients, operators and admins will be listed here."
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
              usersQuery.isFetching && "opacity-60"
            )}
            aria-busy={usersQuery.isFetching}
          >
            {accounts.map((account) => (
              <UserCard
                key={account.id}
                account={account}
                isSelf={account.id === currentUser?.id}
              />
            ))}
          </div>

          {meta ? (
            <ListPagination
              meta={meta}
              onPageChange={setPage}
              isFetching={usersQuery.isFetching}
              itemNoun={["account", "accounts"]}
            />
          ) : null}
        </>
      )}
    </section>
  );
}
