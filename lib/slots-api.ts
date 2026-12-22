import { apiFetch } from "@/lib/api";
import type { PaginationMeta } from "@/types/api";
import type {
  OperatorSlot,
  OperatorSlotInput,
  OperatorSlotPatch,
  SlotStatus,
} from "@/types/appointments";

export interface SlotListQuery {
  from?: string;
  to?: string;
  status?: SlotStatus;
  page?: number;
  limit?: number;
}

export interface SlotListResult {
  slots: OperatorSlot[];
  meta: PaginationMeta;
}

function buildSlotQuery(query: SlotListQuery): string {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.status) params.set("status", query.status);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const value = params.toString();
  return value ? `?${value}` : "";
}

function fallbackMeta(count: number): PaginationMeta {
  return {
    page: 1,
    limit: count,
    total: count,
    totalPages: count > 0 ? 1 : 0,
    hasNextPage: false,
    hasPrevPage: false,
  };
}

export const slotsApi = {
  /** The logged-in operator's own consultation slots (upcoming by default). */
  list: async (query: SlotListQuery = {}): Promise<SlotListResult> => {
    const response = await apiFetch<OperatorSlot[]>(
      `/slots${buildSlotQuery(query)}`
    );
    return {
      slots: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  create: async (input: OperatorSlotInput): Promise<OperatorSlot> => {
    const response = await apiFetch<OperatorSlot>("/slots", {
      method: "POST",
      body: input,
    });
    return response.data;
  },

  update: async (
    slotId: string,
    patch: OperatorSlotPatch
  ): Promise<OperatorSlot> => {
    const response = await apiFetch<OperatorSlot>(
      `/slots/${encodeURIComponent(slotId)}`,
      { method: "PATCH", body: patch }
    );
    return response.data;
  },

  remove: async (slotId: string): Promise<void> => {
    await apiFetch<{ id: string }>(`/slots/${encodeURIComponent(slotId)}`, {
      method: "DELETE",
    });
  },
};
