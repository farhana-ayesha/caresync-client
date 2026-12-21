import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingSummaryProps {
  average: number;
  count: number;
  className?: string;
}

/** Star icon with the rating average and number of patient reviews. */
export function RatingSummary({ average, count, className }: RatingSummaryProps) {
  if (count === 0) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        No patient reviews yet
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Star
        className="h-4 w-4 fill-amber-400 text-amber-400"
        aria-hidden="true"
      />
      <span className="text-sm font-semibold text-foreground">
        {average.toFixed(1)}
      </span>
      <span className="text-xs text-muted-foreground">
        ({count} {count === 1 ? "review" : "reviews"})
      </span>
    </span>
  );
}
