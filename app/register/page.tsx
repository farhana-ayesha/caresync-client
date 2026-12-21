import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { safeNextPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create a CareSync account as a patient or register your practice as a doctor or clinic.",
};

export default async function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  const query = await searchParams;
  const nextParam = typeof query.next === "string" ? query.next : undefined;
  const nextPath = safeNextPath(nextParam);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col justify-center px-4 py-12 sm:px-0 sm:py-16">
      <RegisterForm nextPath={nextPath ?? undefined} />
    </div>
  );
}
