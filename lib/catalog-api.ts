import { apiFetch } from "@/lib/api";
import type {
  ClinicListResponse,
  ContactTicketReceipt,
  DoctorQuery,
  PlatformStats,
  PublicDepartment,
  PublicDoctor,
} from "@/types/catalog";
import type { PaginationMeta } from "@/types/api";

function buildQueryString(query: DoctorQuery): string {
  const params = new URLSearchParams();
  if (query.q?.trim()) params.set("q", query.q.trim());
  if (query.department) params.set("department", query.department);
  if (query.city) params.set("city", query.city);
  if (query.minFee !== undefined && Number.isFinite(query.minFee)) {
    params.set("minFee", String(query.minFee));
  }
  if (query.maxFee !== undefined && Number.isFinite(query.maxFee)) {
    params.set("maxFee", String(query.maxFee));
  }
  if (query.sort) params.set("sort", query.sort);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const value = params.toString();
  return value ? `?${value}` : "";
}

export interface DoctorListResult {
  doctors: PublicDoctor[];
  meta: PaginationMeta;
}

export const catalogApi = {
  departments: async (): Promise<PublicDepartment[]> => {
    const response = await apiFetch<PublicDepartment[]>("/departments");
    return response.data;
  },
  clinics: async (): Promise<ClinicListResponse> => {
    const response = await apiFetch<ClinicListResponse>("/clinics");
    return response.data;
  },
  stats: async (): Promise<PlatformStats> => {
    const response = await apiFetch<PlatformStats>("/stats");
    return response.data;
  },
  doctors: async (query: DoctorQuery = {}): Promise<DoctorListResult> => {
    const response = await apiFetch<PublicDoctor[]>(
      `/doctors${buildQueryString(query)}`
    );
    return {
      doctors: response.data,
      meta: response.meta ?? {
        page: 1,
        limit: response.data.length,
        total: response.data.length,
        totalPages: response.data.length > 0 ? 1 : 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },
  doctor: async (id: string): Promise<PublicDoctor> => {
    const response = await apiFetch<PublicDoctor>(
      `/doctors/${encodeURIComponent(id)}`
    );
    return response.data;
  },
};

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export const contactApi = {
  submit: async (payload: ContactPayload): Promise<ContactTicketReceipt> => {
    const response = await apiFetch<ContactTicketReceipt>("/contact", {
      method: "POST",
      body: payload,
    });
    return response.data;
  },
};
