"use client";

import { LoaderCircle, LogIn } from "lucide-react";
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

interface LoginFormProps {
  /** Same-site path to open after login (e.g. back to a doctor's booking panel). */
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const { user, isLoading, login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Already logged in? Go straight to the intended page or role dashboard.
  useEffect(() => {
    if (!isLoading && user) {
      router.replace(postAuthPath(user.role, nextPath));
    }
  }, [isLoading, user, nextPath, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = "Email is required";
    if (!password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const loggedIn = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${loggedIn.name}`);
      router.replace(postAuthPath(loggedIn.role, nextPath));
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
      toast.success(`Welcome back, ${loggedIn.name}`);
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
        <CardTitle className="text-xl">Welcome back</CardTitle>
        <CardDescription>
          Log in to book appointments and manage your care.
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
            <Label htmlFor="login-email">Email address</Label>
            <Input
              id="login-email"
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
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
            />
            <FieldError message={errors.password} />
          </div>

          <Button type="submit" className="w-full" disabled={busy}>
            {submitting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogIn className="h-4 w-4" aria-hidden="true" />
            )}
            {submitting ? "Logging in..." : "Login"}
          </Button>
        </form>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or continue with
          <span className="h-px flex-1 bg-border" />
        </div>

        <GoogleLoginButton onCredential={handleGoogle} disabled={busy} />

        <p className="text-center text-sm text-muted-foreground">
          New to CareSync?{" "}
          <Link
            href={
              nextPath
                ? `/register?next=${encodeURIComponent(nextPath)}`
                : "/register"
            }
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
