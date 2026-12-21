import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Login",
  description: "Log in to your CareSync account.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12 sm:px-0 sm:py-16">
      <LoginForm />
    </div>
  );
}
