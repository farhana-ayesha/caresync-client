"use client";

import { useQuery } from "@tanstack/react-query";
import { Building, MapPin, Search, Stethoscope, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input, Label, Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { catalogApi } from "@/lib/catalog-api";
import { formatCurrency } from "@/lib/format";

const CLINIC_SKELETON_KEYS = ["one", "two", "three"];

/** Clinic directory loaded from approved doctors, with search and city filter. */
export function ClinicsDirectory() {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");

  const clinicsQuery = useQuery({
    queryKey: ["clinics"],
    queryFn: catalogApi.clinics,
  });

  const clinics = useMemo(
    () => clinicsQuery.data?.clinics ?? [],
    [clinicsQuery.data]
  );
  const cities = clinicsQuery.data?.cities ?? [];

  const filteredClinics = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return clinics.filter((clinic) => {
      if (city && clinic.city !== city) return false;
      if (words.length === 0) return true;
      const haystack = [
        clinic.name,
        clinic.address,
        clinic.city,
        clinic.area ?? "",
        ...clinic.departments.map((department) => department.name),
        ...clinic.doctors.map((doctor) => `${doctor.name} ${doctor.specialization}`),
      ]
        .join(" ")
        .toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [clinics, search, city]);

  const hasFilters = search.trim() !== "" || city !== "";

  function clearFilters() {
    setSearch("");
    setCity("");
  }

  if (clinicsQuery.isPending) {
    return (
      <div className="grid gap-5 md:grid-cols-2" role="status" aria-label="Loading clinics">
        {CLINIC_SKELETON_KEYS.map((key) => (
          <Card key={key} aria-hidden="true">
            <CardHeader className="space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-6 w-40 rounded-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (clinicsQuery.isError) {
    return (
      <ErrorState
        title="Could not load clinics"
        message={clinicsQuery.error.message}
        onRetry={() => void clinicsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="clinic-search">Search clinics</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="clinic-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Clinic, area, department or doctor"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-city">City</Label>
              <Select
                id="clinic-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              >
                <option value="">All cities</option>
                {cities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="ghost"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="sm:mb-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing <span className="font-medium text-foreground">{filteredClinics.length}</span>{" "}
        of <span className="font-medium text-foreground">{clinics.length}</span>{" "}
        {clinics.length === 1 ? "clinic" : "clinics"}
        {hasFilters ? " matching your filters" : ""}
      </p>

      {clinics.length === 0 ? (
        <EmptyState
          icon={Building}
          title="No clinics listed yet"
          description="Clinics appear here once verified doctors publish their chamber details."
          action={
            <Link href="/specialists" className={buttonVariants({ size: "sm" }) }>
              Browse specialists
            </Link>
          }
        />
      ) : filteredClinics.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No clinics match your search"
          description="Try a different clinic name, area or department, or clear the filters to see every clinic."
          action={
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredClinics.map((clinic) => {
            const clinicKey = [
              clinic.name,
              clinic.address,
              clinic.city,
              clinic.area ?? "",
            ].join("|");
            return (
              <Card key={clinicKey} className="flex h-full flex-col">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Building className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle>{clinic.name}</CardTitle>
                      <CardDescription className="mt-1 flex items-start gap-1.5">
                        <MapPin
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {clinic.address}
                          {clinic.area ? `, ${clinic.area}` : ""}, {clinic.city}
                        </span>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-4">
                  {clinic.departments.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {clinic.departments.map((department) => (
                        <Link
                          key={department.id}
                          href={`/specialists?department=${encodeURIComponent(department.slug)}`}
                          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Badge variant="outline" className="hover:bg-muted">
                            {department.name}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                      Doctors at this clinic
                    </p>
                    <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                      {clinic.doctors.map((doctor) => (
                        <li key={doctor.id}>
                          <Link
                            href={`/specialists/${doctor.id}`}
                            className="flex items-center justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-foreground">
                                {doctor.name}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {doctor.specialization} · {doctor.experienceYears}{" "}
                                {doctor.experienceYears === 1 ? "yr" : "yrs"} experience
                              </span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="block text-sm font-semibold text-foreground">
                                {formatCurrency(doctor.consultationFee)}
                              </span>
                              <span className="block text-xs font-medium text-primary">
                                View profile
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
