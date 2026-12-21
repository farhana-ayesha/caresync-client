import { ArrowRight, Bot, Stethoscope } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** Closing call-to-action band on the home page. */
export function CtaSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid gap-8 p-8 sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Not sure which specialist you need?
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Describe your symptoms to the CareSync AI Health Assistant for
              general guidance and a suggested department, or browse our
              verified specialists directly.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/specialists" className={buttonVariants({ size: "lg" })}>
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Browse Specialists
              </Link>
              <Link
                href="/ai-assistant"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <Bot className="h-4 w-4" aria-hidden="true" />
                Ask the AI Assistant
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="rounded-xl bg-accent p-6">
            <p className="text-sm font-semibold text-foreground">
              Are you a doctor or clinic?
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Register as an operator, submit your credentials for verification
              and start publishing consultation slots.
            </p>
            <Link
              href="/register"
              className={buttonVariants({ variant: "outline", size: "sm", className: "mt-4" })}
            >
              Register your practice
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
