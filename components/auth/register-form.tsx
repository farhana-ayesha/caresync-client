"use client";

import { LoaderCircle, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/form";
import { postAuthPath } from "@/lib/auth";
import { getFormErrorDetails } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/api";

const roleOptions: {
  value: Exclude<Role, "admin">;
  title: string;
  description: string;
}[] = [
  {
    value: "user",
    title: "Patient",
    description: "Book consultations and keep track of your health records.",
  },
  {
    value: "operator",
    title: "Doctor / Clinic",
    description: "Offer consultations and manage your schedule and patients.",
  },
];

interface RegisterFormProps {
  /** Same-site path to open after registration. */
  nextPath?: string;
}

export function RegisterForm({ nextPath }: RegisterFormProps) {
  const { user, isLoading, register, loginWithGoogle } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Exclude<Role, "admin">>("user");
  const [profileImage, setProfileImage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(postAuthPath(user.role, nextPath));
    }
  }, [isLoading, user, nextPath, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Name must be at least 2 characters";
    }
    if (!email.trim()) {
      nextErrors.email = "Email is required";
    }
    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters long";
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      nextErrors.password =
        "Password must include at least one uppercase and one lowercase letter";
    }
    if (profileImage.trim()) {
      try {
        new URL(profileImage.trim());
      } catch {
        nextErrors.profileImage = "Profile image must be a valid URL";
      }
    }

    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        profileImage: profileImage.trim() || undefined,
      });
      toast.success("Account created successfully");
      router.replace(postAuthPath(created.role, nextPath));
    } catch (error) {
      const details = getFormErrorDetails(error);
      setErrors(details.fieldErrors);
      setFormError(details.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle(credential: string) {
    setFormError(null);
    setGoogleBusy(true);
    try {
      const loggedIn = await loginWithGoogle(credential);
      toast.success(`Welcome to CareSync, ${loggedIn.name}`);
      router.replace(postAuthPath(loggedIn.role, nextPath));
    } catch (error) {
      const details = getFormErrorDetails(error);
      setErrors(details.fieldErrors);
      setFormError(details.message);
    } finally {
      setGoogleBusy(false);
    }
  }

  const busy = submitting || googleBusy;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          Join CareSync as a patient or register your practice as a doctor or
          clinic.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="register-name">Full name</Label>
            <Input
              id="register-name"
              autoComplete="name"
              placeholder="e.g. Ayesha Rahman"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name)}
            />
            <FieldError message={errors.name} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email address</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
            <FieldError message={errors.email} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
            />
            <p className="text-xs text-muted-foreground">
              At least 6 characters, with one uppercase and one lowercase letter.
            </p>
            <FieldError message={errors.password} />
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium text-foreground">
              I am registering as
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {roleOptions.map((option) => {
                const selected = role === option.value;
                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors",
                      selected
                        ? "border-primary bg-accent"
                        : "border-border hover:bg-muted"
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={option.value}
                      checked={selected}
                      onChange={() => setRole(option.value)}
                      className="mt-1 h-4 w-4 accent-[var(--primary)]"
                    />
                    <span>
                      <span className="block text-sm font-medium text-foreground">
                        {option.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="register-photo">
              Profile image URL{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id="register-photo"
              type="url"
              inputMode="url"
              placeholder="https://i.ibb.co/..."
              value={profileImage}
              onChange={(event) => setProfileImage(event.target.value)}
              aria-invalid={Boolean(errors.profileImage)}
            />
            <p className="text-xs text-muted-foreground">
              You can also upload a photo later from your profile settings.
            </p>
            <FieldError message={errors.profileImage} />
          </div>

          <Button type="submit" className="w-full" disabled={busy}>
            {submitting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or sign up with
          <span className="h-px flex-1 bg-border" />
        </div>

        <GoogleLoginButton onCredential={handleGoogle} disabled={busy} />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={
              nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"
            }
            className="font-medium text-primary hover:underline"
          >
            Login
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
