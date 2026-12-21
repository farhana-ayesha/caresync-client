import { apiFetch } from "@/lib/api";
import type { PaginationMeta } from "@/types/api";
import type {
  AppointmentListQuery,
  AppointmentListResult,
  PublicAppointment,
  PublicSlot,
} from "@/types/appointments";

function buildAppointmentQuery(query: AppointmentListQuery): string {
  const params = new URLSearchParams();
  if (query.scope) params.set("scope", query.scope);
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

export const appointmentsApi = {
  /** Available upcoming slots for one approved doctor (public). */
  doctorSlots: async (
    doctorId: string,
    range: { from?: string; to?: string } = {}
  ): Promise<PublicSlot[]> => {
    const params = new URLSearchParams();
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    const query = params.toString();
    const response = await apiFetch<PublicSlot[]>(
      `/doctors/${encodeURIComponent(doctorId)}/slots${query ? `?${query}` : ""}`
    );
    return response.data;
  },

  /** Reserves a slot for the logged-in patient and starts the payment hold. */
  book: async (slotId: string, symptoms: string): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>("/appointments", {
      method: "POST",
      body: { slotId, symptoms },
    });
    return response.data;
  },

  /**
   * Lists appointments. Patients see their own bookings; operators see the
   * bookings for their own doctor profile.
   */
  list: async (
    query: AppointmentListQuery = {}
  ): Promise<AppointmentListResult> => {
    const response = await apiFetch<PublicAppointment[]>(
      `/appointments${buildAppointmentQuery(query)}`
    );
    return {
      appointments: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  get: async (id: string): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}`
    );
    return response.data;
  },

  /** Cancels one of the patient's own pending appointments. */
  cancel: async (id: string): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}/cancel`,
      { method: "POST", body: {} }
    );
    return response.data;
  },
};
