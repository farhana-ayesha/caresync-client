import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create a CareSync account as a patient or register your practice as a doctor or clinic.",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col justify-center px-4 py-12 sm:px-0 sm:py-16">
      <RegisterForm />
    </div>
  );
}
