"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CircleCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  LoaderCircle,
  Save,
  ShieldAlert,
  Stethoscope,
  Upload,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import {
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { usersApi } from "@/lib/auth-api";
import { catalogApi } from "@/lib/catalog-api";
import { getFormErrorDetails } from "@/lib/form-errors";
import { operatorProfileApi } from "@/lib/operator-profile-api";
import type { PublicDepartment } from "@/types/catalog";
import type {
  OperatorDoctorProfile,
  OperatorDoctorProfileInput,
} from "@/types/operator-profile";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const BANNER_STYLES = {
  pending:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
  rejected:
    "border-destructive/30 bg-destructive/5 text-foreground dark:border-destructive/50",
  approved:
    "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200",
} as const;

interface ProfileFormValues {
  departmentId: string;
  specialization: string;
  qualifications: string;
  experienceYears: string;
  licenseNumber: string;
  licenseDocumentUrl: string;
  clinicName: string;
  clinicAddress: string;
  city: string;
  area: string;
  consultationFee: string;
}

type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

function profileToValues(
  profile: OperatorDoctorProfile | null
): ProfileFormValues {
  return {
    departmentId: profile?.department.id ?? "",
    specialization: profile?.specialization ?? "",
    qualifications: profile?.qualifications ?? "",
    experienceYears: profile ? String(profile.experienceYears) : "",
    licenseNumber: profile?.licenseNumber ?? "",
    licenseDocumentUrl: profile?.licenseDocumentUrl ?? "",
    clinicName: profile?.clinicName ?? "",
    clinicAddress: profile?.clinicAddress ?? "",
    city: profile?.city ?? "",
    area: profile?.area ?? "",
    consultationFee: profile ? String(profile.consultationFee) : "",
  };
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Validates the doctor profile form and converts numbers for the API. */
function parseProfileForm(values: ProfileFormValues): {
  input: OperatorDoctorProfileInput | null;
  errors: ProfileFormErrors;
} {
  const errors: ProfileFormErrors = {};

  if (!values.departmentId) {
    errors.departmentId = "Choose a medical department";
  }

  const specialization = values.specialization.trim();
  if (specialization.length < 2) {
    errors.specialization = "Specialization must be at least 2 characters";
  } else if (specialization.length > 120) {
    errors.specialization = "Specialization must be at most 120 characters";
  }

  const qualifications = values.qualifications.trim();
  if (qualifications.length < 2) {
    errors.qualifications = "Qualifications must be at least 2 characters";
  } else if (qualifications.length > 300) {
    errors.qualifications = "Qualifications must be at most 300 characters";
  }

  const experienceYears = Number(values.experienceYears);
  if (values.experienceYears.trim() === "") {
    errors.experienceYears = "Enter your years of experience";
  } else if (!Number.isInteger(experienceYears)) {
    errors.experienceYears = "Experience must be a whole number of years";
  } else if (experienceYears < 0) {
    errors.experienceYears = "Experience cannot be negative";
  } else if (experienceYears > 70) {
    errors.experienceYears = "Experience must be at most 70 years";
  }

  const licenseNumber = values.licenseNumber.trim();
  if (licenseNumber.length < 2) {
    errors.licenseNumber = "Registration number must be at least 2 characters";
  } else if (licenseNumber.length > 60) {
    errors.licenseNumber = "Registration number must be at most 60 characters";
  }

  const licenseDocumentUrl = values.licenseDocumentUrl.trim();
  if (licenseDocumentUrl.length > 0) {
    if (licenseDocumentUrl.length > 500) {
      errors.licenseDocumentUrl = "License document link is too long";
    } else if (!isValidHttpUrl(licenseDocumentUrl)) {
      errors.licenseDocumentUrl =
        "Enter a valid link starting with http:// or https://";
    }
  }

  const clinicName = values.clinicName.trim();
  if (clinicName.length < 2) {
    errors.clinicName = "Clinic name must be at least 2 characters";
  } else if (clinicName.length > 140) {
    errors.clinicName = "Clinic name must be at most 140 characters";
  }

  const clinicAddress = values.clinicAddress.trim();
  if (clinicAddress.length < 3) {
    errors.clinicAddress = "Clinic address must be at least 3 characters";
  } else if (clinicAddress.length > 300) {
    errors.clinicAddress = "Clinic address must be at most 300 characters";
  }

  const city = values.city.trim();
  if (city.length < 2) {
    errors.city = "City must be at least 2 characters";
  } else if (city.length > 80) {
    errors.city = "City must be at most 80 characters";
  }

  const area = values.area.trim();
  if (area.length > 120) {
    errors.area = "Area must be at most 120 characters";
  }

  const consultationFee = Number(values.consultationFee);
  if (values.consultationFee.trim() === "") {
    errors.consultationFee = "Enter the consultation fee";
  } else if (Number.isNaN(consultationFee)) {
    errors.consultationFee = "Fee must be a number";
  } else if (consultationFee < 0) {
    errors.consultationFee = "Fee cannot be negative";
  } else if (consultationFee > 1_000_000) {
    errors.consultationFee = "Fee is too large";
  }

  if (Object.keys(errors).length > 0) return { input: null, errors };

  return {
    input: {
      departmentId: values.departmentId,
      specialization,
      qualifications,
      experienceYears,
      licenseNumber,
      licenseDocumentUrl: licenseDocumentUrl || undefined,
      clinicName,
      clinicAddress,
      city,
      area: area || undefined,
      consultationFee,
    },
    errors,
  };
}

function VerificationBanner({
  profile,
}: {
  profile: OperatorDoctorProfile | null;
}) {
  if (!profile) {
    return (
      <Card className="border-primary/30 bg-accent">
        <CardContent className="flex items-start gap-3 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Create your doctor profile
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Patients can only find and book you once your profile is complete
              and approved by an administrator. Add your department, credentials,
              BMDC registration and clinic details below.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (profile.verificationStatus === "pending") {
    return (
      <div
        role="status"
        className={`flex items-start gap-3 rounded-xl border p-5 ${BANNER_STYLES.pending}`}
      >
        <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Verification in progress</p>
          <p className="mt-0.5 text-sm opacity-90">
            An administrator is reviewing your license and credentials. You can
            keep editing below; your changes stay in the review queue. Your
            schedule and patient queue unlock as soon as you are approved.
          </p>
        </div>
      </div>
    );
  }

  if (profile.verificationStatus === "rejected") {
    return (
      <div
        role="alert"
        className={`flex items-start gap-3 rounded-xl border p-5 ${BANNER_STYLES.rejected}`}
      >
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold">Verification needs changes</p>
          {profile.verificationNote ? (
            <p className="mt-1 rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground">
              <span className="font-medium">Administrator note: </span>
              {profile.verificationNote}
            </p>
          ) : null}
          <p className="mt-1.5 text-sm text-muted-foreground">
            Update the details requested above and save your profile to submit
            it for review again.
          </p>
        </div>
      </div>
    );
  }

  if (profile.verificationStatus === "approved") {
    return (
      <div
        role="status"
        className={`flex items-start gap-3 rounded-xl border p-5 ${BANNER_STYLES.approved}`}
      >
        <CircleCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Profile approved</p>
          <p className="mt-0.5 text-sm opacity-90">
            Your profile is live in the public specialist catalog and patients
            can book your published slots. Edits to an approved profile stay
            live immediately.
          </p>
          <p className="mt-1 text-sm opacity-90">
            {profile.verifiedBadge
              ? "The verification badge is active on your public listing."
              : "The verification badge is currently turned off by an administrator."}
          </p>
        </div>
      </div>
    );
  }

  return null;
}

interface DoctorProfileFormProps {
  profile: OperatorDoctorProfile | null;
  accountName: string;
  departments: PublicDepartment[];
  departmentsPending: boolean;
  departmentsError: string | null;
  onRetryDepartments: () => void;
}

function DoctorProfileForm({
  profile,
  accountName,
  departments,
  departmentsPending,
  departmentsError,
  onRetryDepartments,
}: DoctorProfileFormProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<ProfileFormValues>(() =>
    profileToValues(profile)
  );
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const saveMutation = useMutation({
    mutationFn: operatorProfileApi.save,
    onSuccess: (saved) => {
      setErrors({});
      setFormError(null);
      const description =
        saved.verificationStatus === "pending"
          ? "An administrator will review your license and credentials before your listing goes live."
          : saved.verificationStatus === "approved"
            ? "Your changes are live on your public profile."
            : "Your profile has been saved.";
      toast.success(
        saved.verificationStatus === "pending"
          ? "Doctor profile submitted for verification"
          : "Doctor profile updated",
        { description }
      );
      void queryClient.invalidateQueries({ queryKey: ["operator", "profile"] });
      void queryClient.invalidateQueries({
        queryKey: ["operator", "analytics"],
      });
      void queryClient.invalidateQueries({ queryKey: ["operator", "slots"] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (error) => {
      const details = getFormErrorDetails(error);
      setErrors(details.fieldErrors);
      setFormError(details.message);
      toast.error(details.message);
    },
  });

  function updateField(field: keyof ProfileFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
    setUploadError(null);
  }

  async function handleLicenseUpload() {
    if (!selectedFile) {
      setUploadError("Choose an image first.");
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(selectedFile.type)) {
      setUploadError("Only JPG, PNG, WEBP or GIF images are allowed.");
      return;
    }
    if (selectedFile.size > MAX_IMAGE_BYTES) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await usersApi.uploadImage(selectedFile);
      updateField("licenseDocumentUrl", uploaded.data.url);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("License image uploaded", {
        description:
          "The link was added below. Save your profile to send it for verification.",
      });
    } catch (error) {
      const details = getFormErrorDetails(error);
      setUploadError(details.message);
      toast.error(details.message);
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { input, errors: nextErrors } = parseProfileForm(values);
    setErrors(nextErrors);
    setFormError(null);
    if (!input) return;
    saveMutation.mutate(input);
  }

  const saving = saveMutation.isPending;
  const disabled = saving || uploading;
  const documentUrl = values.licenseDocumentUrl.trim();

  const submitLabel =
    profile === null
      ? "Submit for verification"
      : profile.verificationStatus === "rejected"
        ? "Save & resubmit"
        : profile.verificationStatus === "pending"
          ? "Update submission"
          : "Save changes";

  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doctor-name">Doctor name</Label>
              <Input
                id="doctor-name"
                value={profile?.doctorName ?? accountName}
                disabled
                readOnly
              />
              <p className="text-xs text-muted-foreground">
                Taken from your account name. Change it in Profile settings.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-department">Medical department</Label>
              <Select
                id="doctor-department"
                value={values.departmentId}
                onChange={(event) =>
                  updateField("departmentId", event.target.value)
                }
                disabled={disabled || departmentsPending}
                aria-invalid={Boolean(errors.departmentId)}
              >
                <option value="">
                  {departmentsPending
                    ? "Loading departments..."
                    : "Select a department"}
                </option>
                {profile &&
                values.departmentId &&
                !departments.some(
                  (department) => department.id === values.departmentId
                ) ? (
                  <option value={values.departmentId}>
                    {profile.department.name}
                  </option>
                ) : null}
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </Select>
              {departmentsError ? (
                <div className="flex flex-wrap items-center gap-2">
                  <FieldError message={departmentsError} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onRetryDepartments}
                    disabled={departmentsPending}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <FieldError message={errors.departmentId} />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-specialization">Specialization</Label>
              <Input
                id="doctor-specialization"
                placeholder="e.g. Interventional Cardiology"
                maxLength={120}
                value={values.specialization}
                onChange={(event) =>
                  updateField("specialization", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.specialization)}
              />
              <FieldError message={errors.specialization} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-experience">Experience (years)</Label>
              <Input
                id="doctor-experience"
                type="number"
                min={0}
                max={70}
                step={1}
                inputMode="numeric"
                placeholder="e.g. 12"
                value={values.experienceYears}
                onChange={(event) =>
                  updateField("experienceYears", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.experienceYears)}
              />
              <FieldError message={errors.experienceYears} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="doctor-qualifications">Qualifications</Label>
              <Textarea
                id="doctor-qualifications"
                className="min-h-20"
                placeholder="e.g. MBBS, FCPS (Medicine), MD (Cardiology) — Dhaka Medical College"
                maxLength={300}
                value={values.qualifications}
                onChange={(event) =>
                  updateField("qualifications", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.qualifications)}
              />
              <FieldError message={errors.qualifications} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-license">BMDC registration number</Label>
              <Input
                id="doctor-license"
                placeholder="e.g. A-12345"
                maxLength={60}
                value={values.licenseNumber}
                onChange={(event) =>
                  updateField("licenseNumber", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.licenseNumber)}
              />
              <FieldError message={errors.licenseNumber} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-fee">Consultation fee (BDT)</Label>
              <Input
                id="doctor-fee"
                type="number"
                min={0}
                step={1}
                inputMode="decimal"
                placeholder="e.g. 800"
                value={values.consultationFee}
                onChange={(event) =>
                  updateField("consultationFee", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.consultationFee)}
              />
              <FieldError message={errors.consultationFee} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-clinic">Clinic or hospital name</Label>
              <Input
                id="doctor-clinic"
                placeholder="e.g. CareSync Heart Centre"
                maxLength={140}
                value={values.clinicName}
                onChange={(event) =>
                  updateField("clinicName", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.clinicName)}
              />
              <FieldError message={errors.clinicName} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-city">City</Label>
              <Input
                id="doctor-city"
                placeholder="e.g. Dhaka"
                maxLength={80}
                value={values.city}
                onChange={(event) => updateField("city", event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(errors.city)}
              />
              <FieldError message={errors.city} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-area">
                Area{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="doctor-area"
                placeholder="e.g. Dhanmondi"
                maxLength={120}
                value={values.area}
                onChange={(event) => updateField("area", event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(errors.area)}
              />
              <FieldError message={errors.area} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="doctor-address">Clinic address</Label>
              <Input
                id="doctor-address"
                placeholder="House, road, landmark — as patients should see it on their booking"
                maxLength={300}
                value={values.clinicAddress}
                onChange={(event) =>
                  updateField("clinicAddress", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.clinicAddress)}
              />
              <FieldError message={errors.clinicAddress} />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  License document
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Upload a clear photo or scan of your BMDC registration
                  certificate, or paste a secure link to the document. Only
                  administrators can review it; it is never shown publicly.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doctor-document-url">Document link</Label>
              <Input
                id="doctor-document-url"
                type="url"
                placeholder="https://..."
                maxLength={500}
                value={values.licenseDocumentUrl}
                onChange={(event) =>
                  updateField("licenseDocumentUrl", event.target.value)
                }
                disabled={disabled}
                aria-invalid={Boolean(errors.licenseDocumentUrl)}
              />
              <FieldError message={errors.licenseDocumentUrl} />
              {documentUrl && isValidHttpUrl(documentUrl) ? (
                <a
                  href={documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Open current document
                </a>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="doctor-document-upload">
                  Or upload a license image
                </Label>
                <input
                  ref={fileInputRef}
                  id="doctor-document-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  disabled={disabled}
                  className="block w-full cursor-pointer rounded-lg border border-input bg-card text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-secondary-foreground hover:file:opacity-90"
                />
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP or GIF, up to 5 MB.
                </p>
                <FieldError message={uploadError ?? undefined} />
              </div>
              <Button
                variant="outline"
                onClick={() => void handleLicenseUpload()}
                disabled={disabled || !selectedFile}
              >
                {uploading ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                {uploading ? "Uploading..." : "Upload image"}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              {profile
                ? profile.verificationStatus === "approved"
                  ? "Approved profiles stay live when you save edits."
                  : "Saving submits your profile to the admin verification queue."
                : "A new profile is submitted to the admin verification queue for approval."}
            </p>
            <Button type="submit" disabled={disabled}>
              {saving ? (
                <LoaderCircle
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? "Saving..." : submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/**
 * Operator doctor profile setup and verification status. Operators create
 * their own profile here; an admin reviews it before it appears publicly.
 */
export function OperatorProfileSection() {
  const { user } = useAuth();
  const profileQuery = useQuery({
    queryKey: ["operator", "profile"],
    queryFn: operatorProfileApi.get,
  });

  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: catalogApi.departments,
  });

  return (
    <section id="profile" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Doctor Profile &amp; Verification
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Create and maintain your public specialist profile. New and revised
          profiles are reviewed by an administrator before going live.
        </p>
      </div>

      {profileQuery.isPending ? (
        <Card role="status" aria-label="Loading doctor profile">
          <CardContent className="space-y-4 p-5 sm:p-6" aria-hidden="true">
            <Skeleton className="h-5 w-48" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : profileQuery.isError ? (
        <ErrorState
          title="Could not load your doctor profile"
          message={profileQuery.error.message}
          onRetry={() => void profileQuery.refetch()}
        />
      ) : (
        <>
          <VerificationBanner profile={profileQuery.data} />
          <DoctorProfileForm
            key={profileQuery.data?.id ?? "new"}
            profile={profileQuery.data}
            accountName={profileQuery.data?.doctorName ?? user?.name ?? ""}
            departments={departmentsQuery.data ?? []}
            departmentsPending={departmentsQuery.isPending}
            departmentsError={
              departmentsQuery.isError
                ? "Could not load the list of departments."
                : null
            }
            onRetryDepartments={() => void departmentsQuery.refetch()}
          />
        </>
      )}
    </section>
  );
}
