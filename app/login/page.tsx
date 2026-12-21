import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Login",
  description: "Log in to your CareSync account.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const query = await searchParams;
  const nextParam = typeof query.next === "string" ? query.next : undefined;
  const nextPath = safeNextPath(nextParam);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12 sm:px-0 sm:py-16">
      <LoginForm nextPath={nextPath ?? undefined} />
    </div>
  );
}
