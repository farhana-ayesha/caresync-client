"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/types/api";

interface ListPaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  isFetching: boolean;
  /** Singular and plural noun for the listed items, e.g. ["doctor", "doctors"]. */
  itemNoun: [string, string];
}

/** "Showing 1–5 of 12 doctors" footer with Previous / Next controls. */
export function ListPagination({
  meta,
  onPageChange,
  isFetching,
  itemNoun,
}: ListPaginationProps) {
  const from = meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const to = Math.min(meta.page * meta.limit, meta.total);
  const noun = meta.total === 1 ? itemNoun[0] : itemNoun[1];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Showing{" "}
        <span className="font-medium text-foreground">
          {from}–{to}
        </span>{" "}
        of <span className="font-medium text-foreground">{meta.total}</span>{" "}
        {noun}
      </p>
      {meta.totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(1, meta.page - 1))}
            disabled={!meta.hasPrevPage || isFetching}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(meta.page + 1)}
            disabled={!meta.hasNextPage || isFetching}
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
