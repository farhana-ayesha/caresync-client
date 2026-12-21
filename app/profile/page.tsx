import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata: Metadata = {
  title: "Profile Settings",
  description: "Manage your CareSync profile details and photo.",
};

export default function ProfilePage() {
  return (
    <RequireAuth>
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-sm font-semibold text-primary">Account</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Profile settings
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Update your personal information and profile photo. Changes are
            saved straight to your CareSync account.
          </p>
        </div>
        <ProfileForm />
      </div>
    </RequireAuth>
  );
}
