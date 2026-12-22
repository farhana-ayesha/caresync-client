import { apiFetch, ApiError } from "@/lib/api";
import type { ApiEnvelope, FieldError, PaginationMeta } from "@/types/api";
import type {
  AppointmentListQuery,
  AppointmentListResult,
  PrescriptionInput,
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

  // ---- Operator queue actions (treating doctor only) ----

  markAttendance: async (
    id: string,
    attendance: "present" | "no-show"
  ): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}/attendance`,
      { method: "PATCH", body: { attendance } }
    );
    return response.data;
  },

  startConsultation: async (id: string): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}/start`,
      { method: "POST", body: {} }
    );
    return response.data;
  },

  completeConsultation: async (
    id: string,
    consultationNotes: string
  ): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}/complete`,
      { method: "POST", body: { consultationNotes } }
    );
    return response.data;
  },

  savePrescription: async (
    id: string,
    input: PrescriptionInput
  ): Promise<PublicAppointment> => {
    const response = await apiFetch<PublicAppointment>(
      `/appointments/${encodeURIComponent(id)}/prescription`,
      { method: "PUT", body: input }
    );
    return response.data;
  },

  /**
   * Downloads the consultation notes and prescription PDF and asks the browser
   * to save it. Errors come back as JSON even though a success is a PDF
   * stream, so this cannot use `apiFetch` directly.
   */
  downloadNotes: async (id: string): Promise<void> => {
    let response: Response;
    try {
      response = await fetch(
        `/api/appointments/${encodeURIComponent(id)}/notes`,
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        }
      );
    } catch {
      throw new ApiError(
        "Could not download the consultation notes. Please check your connection and try again.",
        0,
        "NETWORK_ERROR"
      );
    }

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | (Partial<ApiEnvelope<null>> & { code?: string; errors?: FieldError[] })
        | null;
      throw new ApiError(
        payload?.message ||
          "Could not download the consultation notes. Please try again.",
        response.status,
        payload?.code,
        payload?.errors
      );
    }

    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const match = /filename="([^"]+)"/i.exec(disposition);
    const filename =
      match?.[1]?.replace(/[\\/]/g, "") ||
      `caresync-consultation-notes-${id}.pdf`;

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },
};
