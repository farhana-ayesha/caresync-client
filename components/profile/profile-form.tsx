"use client";

import { LoaderCircle, Save, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { RoleBadge } from "@/components/role-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { UserAvatar } from "@/components/user-avatar";
import { usersApi } from "@/lib/auth-api";
import { getFormErrorDetails } from "@/lib/form-errors";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ProfileForm() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
    setUploadError(null);
  }

  async function handlePhotoUpload() {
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
      const saved = await usersApi.updateProfile({
        profileImage: uploaded.data.url,
      });
      updateUser(saved.data.user);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("Profile photo updated");
    } catch (error) {
      const details = getFormErrorDetails(error);
      setUploadError(details.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Name must be at least 2 characters";
    }
    if (name.trim().length > 80) {
      nextErrors.name = "Name must be at most 80 characters";
    }
    if (bio.trim().length > 600) {
      nextErrors.bio = "Bio must be at most 600 characters";
    }
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const response = await usersApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      });
      const updated = response.data.user;
      updateUser(updated);
      setName(updated.name);
      setPhone(updated.phone ?? "");
      setBio(updated.bio ?? "");
      toast.success("Profile updated successfully");
    } catch (error) {
      const details = getFormErrorDetails(error);
      setErrors(details.fieldErrors);
      setFormError(details.message);
    } finally {
      setSaving(false);
    }
  }

  const joinedDate = new Date(user.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile photo</CardTitle>
          <CardDescription>
            This photo is shown in the navigation bar and on your dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <UserAvatar
              name={name || user.name}
              imageUrl={user.profileImage}
              size="lg"
            />
            <div className="flex-1 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="profile-photo">Choose a new photo</Label>
                <input
                  ref={fileInputRef}
                  id="profile-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="block w-full cursor-pointer rounded-lg border border-input bg-card text-sm text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-secondary-foreground hover:file:opacity-90"
                />
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP or GIF, up to 5 MB. Uploaded securely through
                  ImgBB.
                </p>
                <FieldError message={uploadError ?? undefined} />
              </div>
              <Button
                type="button"
                onClick={handlePhotoUpload}
                disabled={uploading || !selectedFile}
              >
                {uploading ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                {uploading ? "Uploading..." : "Upload photo"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Personal information</CardTitle>
          <CardDescription>
            Keep your contact details up to date so clinics can reach you about
            your appointments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {formError ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleSave} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full name</Label>
                <Input
                  id="profile-name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
                <FieldError message={errors.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email address</Label>
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  readOnly
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">
                Phone number{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+880 17XX-XXXXXX"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(errors.phone)}
              />
              <FieldError message={errors.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-bio">
                About you{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <Textarea
                id="profile-bio"
                placeholder="Share a short introduction, such as your medical background or the kind of care you are looking for."
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                aria-invalid={Boolean(errors.bio)}
                maxLength={600}
              />
              <div className="flex items-center justify-between gap-3">
                <FieldError message={errors.bio} />
                <p className="ml-auto text-xs text-muted-foreground">
                  {bio.length}/600
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <RoleBadge role={user.role} />
                <span>Member since {joinedDate}</span>
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
