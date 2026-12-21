"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, Stethoscope, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DoctorCard } from "@/components/catalog/doctor-card";
import { DoctorGridSkeleton } from "@/components/catalog/doctor-card-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input, Label, Select } from "@/components/ui/form";
import { catalogApi } from "@/lib/catalog-api";
import { cn } from "@/lib/utils";
import type { DoctorQuery, DoctorSort } from "@/types/catalog";

const PAGE_SIZE = 9;

const SORT_OPTIONS: { value: DoctorSort; label: string }[] = [
  { value: "rating", label: "Top rated" },
  { value: "fee_asc", label: "Fee: low to high" },
  { value: "fee_desc", label: "Fee: high to low" },
  { value: "experience", label: "Most experienced" },
  { value: "newest", label: "Newest on CareSync" },
];

const SORT_VALUES = SORT_OPTIONS.map((option) => option.value);

interface CatalogParams {
  q: string;
  department: string;
  city: string;
  minFee: string;
  maxFee: string;
  sort: DoctorSort;
  page: number;
}

function parseCatalogParams(searchParams: URLSearchParams): CatalogParams {
  const sortValue = searchParams.get("sort");
  const pageValue = Number(searchParams.get("page"));
  return {
    q: searchParams.get("q") ?? "",
    department: searchParams.get("department") ?? "",
    city: searchParams.get("city") ?? "",
    minFee: searchParams.get("minFee") ?? "",
    maxFee: searchParams.get("maxFee") ?? "",
    sort: SORT_VALUES.includes(sortValue as DoctorSort)
      ? (sortValue as DoctorSort)
      : "rating",
    page: Number.isInteger(pageValue) && pageValue >= 1 ? pageValue : 1,
  };
}

/** Parses a fee text input; returns undefined when it is empty or invalid. */
function parseFee(value: string): number | undefined {
  if (!/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Only digits are accepted in fee inputs. */
function sanitizeFeeInput(value: string): string {
  return value.replace(/[^\d]/g, "").slice(0, 7);
}

/** Builds page buttons such as [1, "ellipsis", 4, 5, 6, "ellipsis", 10]. */
function getPageItems(current: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) items.push("ellipsis");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < totalPages - 1) items.push("ellipsis");
  items.push(totalPages);
  return items;
}

type ParamPatch = Partial<Record<keyof CatalogParams, string | number | undefined>>;

export function SpecialistsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const params = useMemo(
    () => parseCatalogParams(new URLSearchParams(searchKey)),
    [searchKey]
  );

  // Text and number inputs are kept locally and written to the URL after a
  // short pause, so typing stays smooth and every filter is shareable.
  const [qInput, setQInput] = useState(params.q);
  const [minFeeInput, setMinFeeInput] = useState(params.minFee);
  const [maxFeeInput, setMaxFeeInput] = useState(params.maxFee);

  const updateParams = useCallback(
    (patch: ParamPatch) => {
      const next = new URLSearchParams(searchKey);
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      if (!("page" in patch)) next.delete("page");
      const query = next.toString();
      router.replace(query ? `/specialists?${query}` : "/specialists", {
        scroll: false,
      });
    },
    [router, searchKey]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const patch: ParamPatch = {};
      const nextQ = qInput.trim();
      if (nextQ !== params.q) patch.q = nextQ || undefined;
      if (minFeeInput !== params.minFee) patch.minFee = minFeeInput || undefined;
      if (maxFeeInput !== params.maxFee) patch.maxFee = maxFeeInput || undefined;
      if (Object.keys(patch).length > 0) updateParams(patch);
    }, 400);
    return () => clearTimeout(timer);
  }, [
    qInput,
    minFeeInput,
    maxFeeInput,
    params.q,
    params.minFee,
    params.maxFee,
    updateParams,
  ]);

  const minFee = parseFee(params.minFee);
  const maxFee = parseFee(params.maxFee);
  const feeError =
    minFee !== undefined && maxFee !== undefined && minFee > maxFee
      ? "Minimum fee cannot be greater than maximum fee."
      : null;

  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: catalogApi.departments,
  });
  const clinicsQuery = useQuery({
    queryKey: ["clinics"],
    queryFn: catalogApi.clinics,
  });

  const doctorQuery = useMemo<DoctorQuery>(
    () => ({
      q: params.q || undefined,
      department: params.department || undefined,
      city: params.city || undefined,
      minFee,
      maxFee,
      sort: params.sort,
      page: params.page,
      limit: PAGE_SIZE,
    }),
    [params, minFee, maxFee]
  );

  const doctorsQuery = useQuery({
    queryKey: ["doctors", "list", doctorQuery],
    queryFn: () => catalogApi.doctors(doctorQuery),
    placeholderData: keepPreviousData,
    enabled: !feeError,
  });

  const departments = departmentsQuery.data ?? [];
  const cities = clinicsQuery.data?.cities ?? [];
  const selectedDepartment = departments.find((d) => d.slug === params.department);

  const activeFilters: Array<{ key: keyof CatalogParams; label: string }> = [];
  if (params.q) activeFilters.push({ key: "q", label: `Search: “${params.q}”` });
  if (params.department) {
    activeFilters.push({
      key: "department",
      label: `Department: ${selectedDepartment?.name ?? params.department}`,
    });
  }
  if (params.city) activeFilters.push({ key: "city", label: `City: ${params.city}` });
  if (params.minFee) activeFilters.push({ key: "minFee", label: `Min fee: ৳${params.minFee}` });
  if (params.maxFee) activeFilters.push({ key: "maxFee", label: `Max fee: ৳${params.maxFee}` });

  const page = params.page;
  const result = doctorsQuery.data;
  const meta = result?.meta;
  const doctors = result?.doctors ?? [];
  const hasActiveFilters = activeFilters.length > 0;

  function removeFilter(key: keyof CatalogParams) {
    if (key === "q") {
      setQInput("");
      updateParams({ q: undefined });
    } else if (key === "minFee") {
      setMinFeeInput("");
      updateParams({ minFee: undefined });
    } else if (key === "maxFee") {
      setMaxFeeInput("");
      updateParams({ maxFee: undefined });
    } else {
      updateParams({ [key]: undefined });
    }
  }

  function clearFilters() {
    setQInput("");
    setMinFeeInput("");
    setMaxFeeInput("");
    const sort = params.sort === "rating" ? {} : { sort: params.sort };
    const next = new URLSearchParams(
      Object.entries(sort).map(([key, value]) => [key, String(value)])
    );
    const query = next.toString();
    router.replace(query ? `/specialists?${query}` : "/specialists", {
      scroll: false,
    });
  }

  function goToPage(nextPage: number) {
    updateParams({ page: nextPage > 1 ? nextPage : undefined });
    document
      .getElementById("specialist-results")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const rangeStart = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const rangeEnd = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="p-5 sm:p-6">
          <form
            role="search"
            aria-label="Filter specialists"
            onSubmit={(event) => event.preventDefault()}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
              <Label htmlFor="filter-search">Search</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="filter-search"
                  value={qInput}
                  onChange={(event) => setQInput(event.target.value)}
                  placeholder="Doctor, specialty or clinic"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="filter-department">Department</Label>
              <Select
                id="filter-department"
                value={params.department}
                onChange={(event) =>
                  updateParams({ department: event.target.value || undefined })
                }
              >
                <option value="">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.slug}>
                    {department.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="filter-city">City</Label>
              <Select
                id="filter-city"
                value={params.city}
                onChange={(event) =>
                  updateParams({ city: event.target.value || undefined })
                }
              >
                <option value="">All cities</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5 lg:col-span-1">
              <Label htmlFor="filter-min-fee">Min fee</Label>
              <Input
                id="filter-min-fee"
                inputMode="numeric"
                placeholder="0"
                value={minFeeInput}
                onChange={(event) =>
                  setMinFeeInput(sanitizeFeeInput(event.target.value))
                }
                aria-invalid={Boolean(feeError)}
              />
            </div>

            <div className="space-y-1.5 lg:col-span-1">
              <Label htmlFor="filter-max-fee">Max fee</Label>
              <Input
                id="filter-max-fee"
                inputMode="numeric"
                placeholder="Any"
                value={maxFeeInput}
                onChange={(event) =>
                  setMaxFeeInput(sanitizeFeeInput(event.target.value))
                }
                aria-invalid={Boolean(feeError)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
              <Label htmlFor="filter-sort">Sort by</Label>
              <Select
                id="filter-sort"
                value={params.sort}
                onChange={(event) =>
                  updateParams({
                    sort: event.target.value === "rating" ? undefined : event.target.value,
                  })
                }
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </form>

          {feeError ? (
            <p role="alert" className="mt-3 text-sm font-medium text-destructive">
              {feeError}
            </p>
          ) : null}

          {hasActiveFilters ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <SlidersHorizontal
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => removeFilter(filter.key)}
                  aria-label={`Remove filter ${filter.label}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 py-1 pl-3 pr-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {filter.label}
                  <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
              ))}
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear all
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <section id="specialist-results" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {meta && meta.total > 0 ? (
              <>
                Showing{" "}
                <span className="font-medium text-foreground">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground">{meta.total}</span>{" "}
                {meta.total === 1 ? "specialist" : "specialists"}
              </>
            ) : doctorsQuery.isPending ? (
              "Loading specialists..."
            ) : (
              "No specialists to show"
            )}
          </p>
          {doctorsQuery.isFetching && !doctorsQuery.isPending ? (
            <span className="text-xs text-muted-foreground">Updating results...</span>
          ) : null}
        </div>

        {doctorsQuery.isPending ? (
          <DoctorGridSkeleton count={6} />
        ) : doctorsQuery.isError ? (
          <ErrorState
            title="Could not load specialists"
            message={doctorsQuery.error.message}
            onRetry={() => void doctorsQuery.refetch()}
          />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={hasActiveFilters ? Search : Stethoscope}
            title={
              hasActiveFilters
                ? "No specialists match your filters"
                : "No verified specialists yet"
            }
            description={
              hasActiveFilters
                ? "Try removing a filter or widening your fee range to see more verified specialists."
                : "Our admin team is reviewing doctor applications. Approved specialists will appear here as soon as they are verified."
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear all filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3")}>
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && !doctorsQuery.isError ? (
          <nav
            aria-label="Specialist pages"
            className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page - 1)}
              disabled={!meta.hasPrevPage}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            {getPageItems(meta.page, meta.totalPages).map((item, index) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1.5 text-sm text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <Button
                  key={item}
                  variant={item === meta.page ? "primary" : "outline"}
                  size="sm"
                  onClick={() => goToPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === meta.page ? "page" : undefined}
                  className="min-w-9"
                >
                  {item}
                </Button>
              )
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page + 1)}
              disabled={!meta.hasNextPage}
              aria-label="Next page"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
