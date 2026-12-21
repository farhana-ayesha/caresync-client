"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { DepartmentIcon } from "@/components/catalog/department-icon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { catalogApi } from "@/lib/catalog-api";

/** Home page section: interactive department cards with live doctor counts. */
export function DepartmentsSection() {
  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: catalogApi.departments,
  });

  return (
    <section className="border-y border-border bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">
            Browse by department
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Care for every part of your health
          </h2>
          <p className="mt-3 text-muted-foreground">
            Choose a department to see verified specialists, consultation fees
            and available appointment slots.
          </p>
        </div>

        <div className="mt-10">
          {departmentsQuery.isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} aria-hidden="true">
                  <CardHeader className="space-y-3">
                    <Skeleton className="h-11 w-11 rounded-xl" />
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : departmentsQuery.isError ? (
            <ErrorState
              title="Could not load departments"
              message={departmentsQuery.error.message}
              onRetry={() => void departmentsQuery.refetch()}
            />
          ) : departmentsQuery.data.length === 0 ? (
            <EmptyState
              title="No departments published"
              description="Medical departments will appear here once they are added by the CareSync team."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {departmentsQuery.data.map((department) => (
                <Link
                  key={department.id}
                  href={`/specialists?department=${encodeURIComponent(department.slug)}`}
                  className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Card className="h-full transition-all group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-md">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <DepartmentIcon
                            icon={department.icon}
                            className="h-5 w-5"
                          />
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                          {department.doctorCount ?? 0}{" "}
                          {(department.doctorCount ?? 0) === 1
                            ? "specialist"
                            : "specialists"}
                        </span>
                      </div>
                      <CardTitle className="flex items-center justify-between gap-2 text-lg">
                        {department.name}
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {department.description}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
