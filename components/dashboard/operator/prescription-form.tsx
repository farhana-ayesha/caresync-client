"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pill, Plus, Save, Trash2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { ApiError } from "@/lib/api";
import { appointmentsApi } from "@/lib/appointments-api";
import { formatDateTime } from "@/lib/format";
import { getFormErrorDetails } from "@/lib/form-errors";
import type {
  Prescription,
  PrescriptionInput,
} from "@/types/appointments";

const MAX_MEDICATIONS = 10;

interface MedicationRow {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

function emptyMedication(): MedicationRow {
  return { name: "", dosage: "", frequency: "", duration: "", instructions: "" };
}

function rowsFromPrescription(prescription: Prescription | null): MedicationRow[] {
  if (!prescription || prescription.medications.length === 0) {
    return [emptyMedication()];
  }
  return prescription.medications.map((medication) => ({
    name: medication.name,
    dosage: medication.dosage,
    frequency: medication.frequency,
    duration: medication.duration,
    instructions: medication.instructions ?? "",
  }));
}

/** Read-only summary of a digital prescription issued by the doctor. */
export function PrescriptionSummary({
  prescription,
}: {
  prescription: Prescription;
}) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <Pill className="h-4 w-4 text-primary" aria-hidden="true" />
          Digital prescription
        </p>
        <span className="text-xs text-muted-foreground">
          Issued {formatDateTime(prescription.issuedAt)}
        </span>
      </div>

      <ul className="space-y-2">
        {prescription.medications.map((medication, index) => (
          <li
            key={`${medication.name}-${index}`}
            className="rounded-md border border-border bg-card px-3 py-2 text-sm"
          >
            <p className="font-medium text-foreground">
              {index + 1}. {medication.name}{" "}
              <span className="font-normal text-muted-foreground">
                · {medication.dosage}
              </span>
            </p>
            <p className="text-muted-foreground">
              {medication.frequency} · {medication.duration}
            </p>
            {medication.instructions ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Instructions: {medication.instructions}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

      {prescription.advice ? (
        <p className="text-sm text-foreground">
          <span className="font-medium">General advice: </span>
          <span className="text-muted-foreground">{prescription.advice}</span>
        </p>
      ) : null}
    </div>
  );
}

interface PrescriptionFormProps {
  appointmentId: string;
  initial: Prescription | null;
  onDone: () => void;
  onCancel: () => void;
}

/** Editable form used to issue or revise a digital prescription. */
export function PrescriptionForm({
  appointmentId,
  initial,
  onDone,
  onCancel,
}: PrescriptionFormProps) {
  const queryClient = useQueryClient();
  const idPrefix = useId();
  const [medications, setMedications] = useState<MedicationRow[]>(() =>
    rowsFromPrescription(initial)
  );
  const [advice, setAdvice] = useState(initial?.advice ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: PrescriptionInput) =>
      appointmentsApi.savePrescription(appointmentId, input),
    onSuccess: () => {
      toast.success(initial ? "Prescription updated" : "Prescription issued", {
        description:
          "The patient can see it on their appointment and in the downloadable consultation notes.",
      });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      onDone();
    },
    onError: (error) => {
      const details = getFormErrorDetails(error);
      setFieldErrors(details.fieldErrors);
      setFormError(details.message);
      toast.error(details.message);
      if (error instanceof ApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      }
    },
  });

  function updateMedication(
    index: number,
    field: keyof MedicationRow,
    value: string
  ) {
    setMedications((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      )
    );
  }

  function addMedication() {
    setMedications((current) =>
      current.length >= MAX_MEDICATIONS ? current : [...current, emptyMedication()]
    );
  }

  function removeMedication(index: number) {
    setMedications((current) =>
      current.length <= 1
        ? current
        : current.filter((_, rowIndex) => rowIndex !== index)
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    medications.forEach((row, index) => {
      if (row.name.trim().length < 2) {
        errors[`medications.${index}.name`] = "Enter the medicine name";
      }
      if (!row.dosage.trim()) {
        errors[`medications.${index}.dosage`] = "Enter the dosage";
      }
      if (!row.frequency.trim()) {
        errors[`medications.${index}.frequency`] =
          "Enter how often it is taken";
      }
      if (!row.duration.trim()) {
        errors[`medications.${index}.duration`] = "Enter the duration";
      }
    });
    if (advice.trim().length > 1000) {
      errors.advice = "Advice must be at most 1000 characters";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    mutation.mutate({
      medications: medications.map((row) => ({
        name: row.name.trim(),
        dosage: row.dosage.trim(),
        frequency: row.frequency.trim(),
        duration: row.duration.trim(),
        ...(row.instructions.trim()
          ? { instructions: row.instructions.trim() }
          : {}),
      })),
      ...(advice.trim() ? { advice: advice.trim() } : {}),
    });
  }

  const pending = mutation.isPending;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-primary/30 bg-accent/40 p-4"
      noValidate
    >
      <div>
        <p className="text-sm font-semibold text-foreground">
          {initial ? "Revise digital prescription" : "Issue digital prescription"}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Add one row per medicine. The prescription is attached to this
          appointment for the patient to view and download.
        </p>
      </div>

      <div className="space-y-3">
        {medications.map((medication, index) => {
          const error = (field: string) =>
            fieldErrors[`medications.${index}.${field}`];

          return (
            <div
              key={index}
              className="space-y-3 rounded-lg border border-border bg-card p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Medication {index + 1}
                </p>
                {medications.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMedication(index)}
                    disabled={pending}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`${idPrefix}-name-${index}`}>
                    Medicine name
                  </Label>
                  <Input
                    id={`${idPrefix}-name-${index}`}
                    placeholder="e.g. Aspirin 75 mg"
                    maxLength={100}
                    value={medication.name}
                    onChange={(event) =>
                      updateMedication(index, "name", event.target.value)
                    }
                    disabled={pending}
                    aria-invalid={Boolean(error("name"))}
                  />
                  <FieldError message={error("name")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${idPrefix}-dosage-${index}`}>Dosage</Label>
                  <Input
                    id={`${idPrefix}-dosage-${index}`}
                    placeholder="e.g. 1 tablet"
                    maxLength={80}
                    value={medication.dosage}
                    onChange={(event) =>
                      updateMedication(index, "dosage", event.target.value)
                    }
                    disabled={pending}
                    aria-invalid={Boolean(error("dosage"))}
                  />
                  <FieldError message={error("dosage")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${idPrefix}-frequency-${index}`}>
                    Frequency
                  </Label>
                  <Input
                    id={`${idPrefix}-frequency-${index}`}
                    placeholder="e.g. Twice daily"
                    maxLength={80}
                    value={medication.frequency}
                    onChange={(event) =>
                      updateMedication(index, "frequency", event.target.value)
                    }
                    disabled={pending}
                    aria-invalid={Boolean(error("frequency"))}
                  />
                  <FieldError message={error("frequency")} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${idPrefix}-duration-${index}`}>
                    Duration
                  </Label>
                  <Input
                    id={`${idPrefix}-duration-${index}`}
                    placeholder="e.g. 14 days"
                    maxLength={80}
                    value={medication.duration}
                    onChange={(event) =>
                      updateMedication(index, "duration", event.target.value)
                    }
                    disabled={pending}
                    aria-invalid={Boolean(error("duration"))}
                  />
                  <FieldError message={error("duration")} />
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor={`${idPrefix}-instructions-${index}`}>
                    Instructions (optional)
                  </Label>
                  <Input
                    id={`${idPrefix}-instructions-${index}`}
                    placeholder="e.g. Take after food with a full glass of water"
                    maxLength={200}
                    value={medication.instructions}
                    onChange={(event) =>
                      updateMedication(index, "instructions", event.target.value)
                    }
                    disabled={pending}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {medications.length < MAX_MEDICATIONS ? (
        <Button
          variant="outline"
          size="sm"
          onClick={addMedication}
          disabled={pending}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add another medication
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">
          A prescription can include up to {MAX_MEDICATIONS} medications.
        </p>
      )}

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-advice`}>General advice (optional)</Label>
        <Textarea
          id={`${idPrefix}-advice`}
          placeholder="Diet, rest, warning signs to watch for, or when to follow up."
          maxLength={1000}
          value={advice}
          onChange={(event) => setAdvice(event.target.value)}
          disabled={pending}
          aria-invalid={Boolean(fieldErrors.advice)}
        />
        <FieldError message={fieldErrors.advice} />
      </div>

      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {pending
            ? "Saving..."
            : initial
              ? "Update prescription"
              : "Issue prescription"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
