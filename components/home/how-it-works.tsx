import {
  CalendarCheck,
  CreditCard,
  Search,
  Video,
  type LucideIcon,
} from "lucide-react";
import { workflowSteps } from "@/content/how-it-works";

const stepIcons: Record<string, LucideIcon> = {
  search: Search,
  calendar: CalendarCheck,
  payment: CreditCard,
  video: Video,
};

/** Four-step workflow: Find Doctor -> Pick Slot -> Instant Payment -> Get Consultation. */
export function HowItWorksSteps() {
  return (
    <ol className="relative mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {workflowSteps.map((step, index) => {
        const Icon = stepIcons[step.icon] ?? Search;
        return (
          <li key={step.title} className="relative">
            <div className="flex h-full flex-col rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-muted-foreground/70">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.summary}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
