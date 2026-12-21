"use client";

import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { testimonials } from "@/content/testimonials";
import { cn } from "@/lib/utils";

const AUTO_ADVANCE_MS = 7000;

/** Auto-advancing patient feedback slider with manual controls. */
export function TestimonialSlider() {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const total = testimonials.length;

  useEffect(() => {
    if (reduceMotion || total <= 1) return;
    const timer = setTimeout(() => {
      setIndex((current) => (current + 1) % total);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [index, reduceMotion, total]);

  const active = testimonials[index] ?? testimonials[0];
  if (!active) return null;

  const goTo = (next: number) => setIndex((next + total) % total);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative mx-auto max-w-3xl">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10">
          <Quote
            className="h-8 w-8 text-primary/30"
            aria-hidden="true"
          />
          <div aria-live="polite" className="mt-4 min-h-44 sm:min-h-36">
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={index}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                <div
                  className="flex items-center gap-1"
                  aria-label={`Rated ${active.rating} out of 5`}
                >
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star
                      key={starIndex}
                      className={cn(
                        "h-4 w-4",
                        starIndex < active.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/30"
                      )}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <blockquote className="mt-4 text-base leading-relaxed text-foreground sm:text-lg">
                  “{active.quote}”
                </blockquote>
                <figcaption className="mt-5">
                  <span className="block text-sm font-semibold text-foreground">
                    {active.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {active.location} · {active.context}
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Patient stories">
              {testimonials.map((item, dotIndex) => (
                <button
                  key={item.name}
                  type="button"
                  role="tab"
                  aria-selected={dotIndex === index}
                  aria-label={`Show story from ${item.name}`}
                  onClick={() => goTo(dotIndex)}
                  className={cn(
                    "h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    dotIndex === index
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9"
                aria-label="Previous patient story"
                onClick={() => goTo(index - 1)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9"
                aria-label="Next patient story"
                onClick={() => goTo(index + 1)}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
