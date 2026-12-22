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
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Video,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Input, Label, Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { appointmentModeLabels } from "@/lib/auth";
import {
  formatCurrency,
  formatDateTime,
  formatTime,
  getSlotDateParts,
} from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import { slotsApi } from "@/lib/slots-api";
import type {
  OperatorSlot,
  OperatorSlotInput,
  SlotMode,
} from "@/types/appointments";

const PAGE_SIZE = 5;
const ROW_SKELETON_KEYS = ["one", "two", "three", "four", "five"];

interface SlotFormValues {
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: string;
  mode: SlotMode;
}

type SlotFormErrors = Partial<Record<keyof SlotFormValues, string>>;

const EMPTY_FORM: SlotFormValues = {
  date: "",
  startTime: "09:00",
  endTime: "09:30",
  consultationFee: "",
  mode: "in-person",
};

/** Today's date in Bangladesh time, formatted as YYYY-MM-DD. */
function todayInDhaka(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

/** Validates the slot form and converts the fee to a number. */
function parseSlotForm(values: SlotFormValues): {
  input: OperatorSlotInput | null;
  errors: SlotFormErrors;
} {
  const errors: SlotFormErrors = {};

  if (!values.date) errors.date = "Choose a consultation date";
  if (!values.startTime) errors.startTime = "Choose a start time";
  if (!values.endTime) {
    errors.endTime = "Choose an end time";
  } else if (values.startTime && values.endTime <= values.startTime) {
    errors.endTime = "End time must be after the start time";
  }

  const fee = Number(values.consultationFee);
  if (values.consultationFee.trim() === "") {
    errors.consultationFee = "Enter the consultation fee";
  } else if (Number.isNaN(fee)) {
    errors.consultationFee = "Fee must be a number";
  } else if (fee < 0) {
    errors.consultationFee = "Fee cannot be negative";
  } else if (fee > 1_000_000) {
    errors.consultationFee = "Fee is too large";
  }

  if (Object.keys(errors).length > 0) return { input: null, errors };

  return {
    input: {
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      consultationFee: fee,
      mode: values.mode,
    },
    errors,
  };
}

function slotState(slot: OperatorSlot): {
  label: string;
  variant: "success" | "warning" | "info";
  canManage: boolean;
} {
  if (slot.status === "booked") {
    return { label: "Booked", variant: "info", canManage: false };
  }
  if (slot.status === "held" && slot.lockExpiresAt) {
    return { label: "Held", variant: "warning", canManage: false };
  }
  return { label: "Available", variant: "success", canManage: true };
}

interface SlotFormFieldsProps {
  idPrefix: string;
  values: SlotFormValues;
  errors: SlotFormErrors;
  disabled: boolean;
  minDate: string;
  onChange: (field: keyof SlotFormValues, value: string) => void;
}

function SlotFormFields({
  idPrefix,
  values,
  errors,
  disabled,
  minDate,
  onChange,
}: SlotFormFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-date`}>Date</Label>
        <Input
          id={`${idPrefix}-date`}
          type="date"
          min={minDate}
          value={values.date}
          onChange={(event) => onChange("date", event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(errors.date)}
        />
        <FieldError message={errors.date} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-start`}>Start time</Label>
        <Input
          id={`${idPrefix}-start`}
          type="time"
          value={values.startTime}
          onChange={(event) => onChange("startTime", event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(errors.startTime)}
        />
        <FieldError message={errors.startTime} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-end`}>End time</Label>
        <Input
          id={`${idPrefix}-end`}
          type="time"
          value={values.endTime}
          onChange={(event) => onChange("endTime", event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(errors.endTime)}
        />
        <FieldError message={errors.endTime} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-fee`}>Consultation fee (BDT)</Label>
        <Input
          id={`${idPrefix}-fee`}
          type="number"
          min={0}
          step={1}
          inputMode="decimal"
          placeholder="e.g. 800"
          value={values.consultationFee}
          onChange={(event) => onChange("consultationFee", event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(errors.consultationFee)}
        />
        <FieldError message={errors.consultationFee} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-mode`}>Mode</Label>
        <Select
          id={`${idPrefix}-mode`}
          value={values.mode}
          onChange={(event) => onChange("mode", event.target.value)}
          disabled={disabled}
        >
          <option value="in-person">In-Person</option>
          <option value="online">Online</option>
        </Select>
        <FieldError message={errors.mode} />
      </div>
    </div>
  );
}

/** Create, edit and remove consultation slots for the logged-in operator. */
export function SlotManager() {
  const queryClient = useQueryClient();
  const minDate = todayInDhaka();

  const [page, setPage] = useState(1);
  const [form, setForm] = useState<SlotFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<SlotFormErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SlotFormValues>(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState<SlotFormErrors>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const slotsQuery = useQuery({
    queryKey: ["operator", "slots", page],
    queryFn: () => slotsApi.list({ page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: slotsApi.create,
    onSuccess: () => {
      setForm(EMPTY_FORM);
      setFormErrors({});
      setPage(1);
      toast.success("Slot added", {
        description: "Patients can now book this consultation time.",
      });
      void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
    },
    onError: (error) => {
      const details = getFormErrorDetails(error);
      setFormErrors(details.fieldErrors);
      toast.error(details.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      slotId,
      input,
    }: {
      slotId: string;
      input: OperatorSlotInput;
    }) => slotsApi.update(slotId, input),
    onSuccess: () => {
      setEditingId(null);
      setEditErrors({});
      toast.success("Slot updated", {
        description: "The new time and fee are now live on your profile.",
      });
      void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
    },
    onError: (error) => {
      const details = getFormErrorDetails(error);
      setEditErrors(details.fieldErrors);
      toast.error(details.message);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: slotsApi.remove,
    onSuccess: () => {
      setConfirmDeleteId(null);
      toast.success("Slot deleted", {
        description: "The slot is no longer available for booking.",
      });
      if (page > 1 && (slotsQuery.data?.slots.length ?? 0) <= 1) {
        setPage((current) => Math.max(1, current - 1));
      }
      void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
    },
    onError: (error) => {
      setConfirmDeleteId(null);
      toast.error(getFormErrorDetails(error).message);
      void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
    },
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { input, errors } = parseSlotForm(form);
    setFormErrors(errors);
    if (!input) return;
    createMutation.mutate(input);
  }

  function startEdit(slot: OperatorSlot) {
    setEditingId(slot.id);
    setEditErrors({});
    setConfirmDeleteId(null);
    setEditForm({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      consultationFee: String(slot.consultationFee),
      mode: slot.mode,
    });
  }

  function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;
    const { input, errors } = parseSlotForm(editForm);
    setEditErrors(errors);
    if (!input) return;
    updateMutation.mutate({ slotId: editingId, input });
  }

  const slots = slotsQuery.data?.slots ?? [];
  const meta = slotsQuery.data?.meta;
  const accessError =
    slotsQuery.isError &&
    slotsQuery.error instanceof ApiError &&
    (slotsQuery.error.code === "DOCTOR_NOT_APPROVED" ||
      slotsQuery.error.code === "DOCTOR_PROFILE_NOT_FOUND")
      ? slotsQuery.error
      : null;

  return (
    <section id="schedule" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Manage Schedule &amp; Slots
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Create, edit and remove consultation slots. Overlapping times are
          rejected so patients never see a double-booked schedule.
        </p>
      </div>

      {accessError ? (
        <Card className="border-primary/30 bg-accent">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {accessError.code === "DOCTOR_PROFILE_NOT_FOUND"
                    ? "Your doctor profile is not set up yet"
                    : "Your schedule unlocks after verification"}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {accessError.code === "DOCTOR_PROFILE_NOT_FOUND"
                    ? "Create your doctor profile in the section above before you can publish consultation slots."
                    : "An admin is reviewing your credentials. You can publish consultation slots as soon as your profile is approved."}
                </p>
              </div>
            </div>
            <a
              href="#profile"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {accessError.code === "DOCTOR_PROFILE_NOT_FOUND"
                ? "Set up profile"
                : "View verification status"}
            </a>
          </CardContent>
        </Card>
      ) : slotsQuery.isPending ? (
        <div className="space-y-4" role="status" aria-label="Loading your slots">
          <Card aria-hidden="true">
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
              {ROW_SKELETON_KEYS.map((key) => (
                <div key={key} className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card aria-hidden="true">
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </CardContent>
          </Card>
        </div>
      ) : slotsQuery.isError ? (
        <ErrorState
          title="Could not load your schedule"
          message={slotsQuery.error.message}
          onRetry={() => void slotsQuery.refetch()}
        />
      ) : (
        <>
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <CalendarPlus className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Add a consultation slot
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Pick a date, time, fee and mode. Your doctor profile, clinic
                    and name are taken automatically from your account.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="space-y-4" noValidate>
                <SlotFormFields
                  idPrefix="new-slot"
                  values={form}
                  errors={formErrors}
                  disabled={createMutation.isPending}
                  minDate={minDate}
                  onChange={(field, value) => {
                    setForm((current) => ({ ...current, [field]: value }));
                    if (formErrors[field]) {
                      setFormErrors((current) => ({ ...current, [field]: undefined }));
                    }
                  }}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? (
                      <LoaderCircle
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    {createMutation.isPending ? "Adding slot..." : "Add slot"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Upcoming slots
              </h3>
              {meta ? (
                <p className="text-sm text-muted-foreground">
                  {meta.total} {meta.total === 1 ? "slot" : "slots"} scheduled
                </p>
              ) : null}
            </div>

            {slots.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming slots"
                description="Add your first consultation slot above so patients can book a visit with you."
              />
            ) : (
              <Card>
                <ul
                  className={
                    slotsQuery.isFetching
                      ? "divide-y divide-border opacity-60 transition-opacity"
                      : "divide-y divide-border"
                  }
                  aria-busy={slotsQuery.isFetching}
                >
                  {slots.map((slot) => {
                    const state = slotState(slot);
                    const parts = getSlotDateParts(slot.date);
                    const isEditing = editingId === slot.id;
                    const isDeleting = confirmDeleteId === slot.id;
                    const deleting =
                      deleteMutation.isPending &&
                      deleteMutation.variables === slot.id;

                    return (
                      <li key={slot.id} className="p-5">
                        {isEditing ? (
                          <form onSubmit={handleUpdate} className="space-y-4" noValidate>
                            <p className="text-sm font-semibold text-foreground">
                              Edit consultation slot
                            </p>
                            <SlotFormFields
                              idPrefix={`edit-slot-${slot.id}`}
                              values={editForm}
                              errors={editErrors}
                              disabled={updateMutation.isPending}
                              minDate={minDate}
                              onChange={(field, value) => {
                                setEditForm((current) => ({
                                  ...current,
                                  [field]: value,
                                }));
                                if (editErrors[field]) {
                                  setEditErrors((current) => ({
                                    ...current,
                                    [field]: undefined,
                                  }));
                                }
                              }}
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="submit"
                                size="sm"
                                disabled={updateMutation.isPending}
                              >
                                {updateMutation.isPending ? (
                                  <LoaderCircle
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {updateMutation.isPending
                                  ? "Saving..."
                                  : "Save changes"}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditErrors({});
                                }}
                                disabled={updateMutation.isPending}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex min-w-0 items-start gap-4">
                                <time
                                  dateTime={slot.date}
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
                                    <h4 className="text-base font-semibold text-foreground">
                                      {formatTime(slot.startTime)} –{" "}
                                      {formatTime(slot.endTime)}
                                    </h4>
                                    <Badge variant={state.variant}>
                                      {state.label}
                                    </Badge>
                                  </div>
                                  <p className="inline-flex items-center gap-1.5 text-sm text-foreground">
                                    {slot.mode === "online" ? (
                                      <Video
                                        className="h-4 w-4 text-primary"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Building
                                        className="h-4 w-4 text-primary"
                                        aria-hidden="true"
                                      />
                                    )}
                                    {appointmentModeLabels[slot.mode]}
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {slot.status === "booked"
                                      ? "A patient has booked this slot."
                                      : slot.status === "held" && slot.lockExpiresAt
                                        ? `Temporarily held by a patient until ${formatDateTime(slot.lockExpiresAt)}.`
                                        : "Open for patients to book on your public profile."}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                                <div className="sm:text-right">
                                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    Consultation fee
                                  </p>
                                  <p className="mt-0.5 text-lg font-bold text-foreground">
                                    {formatCurrency(slot.consultationFee)}
                                  </p>
                                </div>
                                {state.canManage ? (
                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => startEdit(slot)}
                                      disabled={deleting}
                                    >
                                      <Pencil
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Edit
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setConfirmDeleteId(slot.id)}
                                      disabled={deleting}
                                    >
                                      <Trash2
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Delete
                                    </Button>
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            {isDeleting ? (
                              <div
                                role="alertdialog"
                                aria-label="Confirm slot deletion"
                                className="mt-4 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <p className="text-sm text-foreground">
                                  Remove this consultation slot? Patients will no
                                  longer be able to book it. This cannot be
                                  undone.
                                </p>
                                <div className="flex shrink-0 gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmDeleteId(null)}
                                    disabled={deleting}
                                  >
                                    Keep slot
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => deleteMutation.mutate(slot.id)}
                                    disabled={deleting}
                                  >
                                    {deleting ? (
                                      <LoaderCircle
                                        className="h-3.5 w-3.5 animate-spin"
                                        aria-hidden="true"
                                      />
                                    ) : null}
                                    {deleting ? "Deleting..." : "Yes, delete"}
                                  </Button>
                                </div>
                              </div>
                            ) : null}
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}

            {meta && meta.totalPages > 1 ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  Page {meta.page} of {meta.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={!meta.hasPrevPage || slotsQuery.isFetching}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={!meta.hasNextPage || slotsQuery.isFetching}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
