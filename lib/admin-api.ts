import { apiFetch } from "@/lib/api";
import type { PaginationMeta, Role } from "@/types/api";
import type {
  AdminAuditLogEntry,
  AdminAuditQuery,
  AdminDoctorQuery,
  AdminDoctorSummary,
  AdminOverview,
  AdminPaymentQuery,
  AdminPaymentRecord,
  AdminUserQuery,
  AdminUserSummary,
} from "@/types/admin";

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const value = search.toString();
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

export interface AdminDoctorListResult {
  doctors: AdminDoctorSummary[];
  meta: PaginationMeta;
}

export interface AdminUserListResult {
  users: AdminUserSummary[];
  meta: PaginationMeta;
}

export interface AdminPaymentListResult {
  payments: AdminPaymentRecord[];
  meta: PaginationMeta;
}

export interface AdminAuditListResult {
  logs: AdminAuditLogEntry[];
  meta: PaginationMeta;
}

export const adminApi = {
  /** Platform-wide totals, monthly revenue and top specialties. */
  overview: async (): Promise<AdminOverview> => {
    const response = await apiFetch<AdminOverview>("/admin/overview");
    return response.data;
  },

  /** Doctor profiles awaiting or completing verification. */
  listDoctors: async (
    query: AdminDoctorQuery = {}
  ): Promise<AdminDoctorListResult> => {
    const response = await apiFetch<AdminDoctorSummary[]>(
      `/admin/doctors${buildQuery({
        status: query.status,
        q: query.q?.trim(),
        page: query.page,
        limit: query.limit,
      })}`
    );
    return {
      doctors: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  reviewDoctor: async (
    doctorId: string,
    payload: { action: "approve" | "reject"; note?: string }
  ): Promise<AdminDoctorSummary> => {
    const response = await apiFetch<AdminDoctorSummary>(
      `/admin/doctors/${encodeURIComponent(doctorId)}/verification`,
      { method: "PATCH", body: payload }
    );
    return response.data;
  },

  setBadge: async (
    doctorId: string,
    verifiedBadge: boolean
  ): Promise<AdminDoctorSummary> => {
    const response = await apiFetch<AdminDoctorSummary>(
      `/admin/doctors/${encodeURIComponent(doctorId)}/badge`,
      { method: "PATCH", body: { verifiedBadge } }
    );
    return response.data;
  },

  /** All accounts, filterable by role, account status and search text. */
  listUsers: async (
    query: AdminUserQuery = {}
  ): Promise<AdminUserListResult> => {
    const response = await apiFetch<AdminUserSummary[]>(
      `/admin/users${buildQuery({
        role: query.role,
        status: query.status,
        q: query.q?.trim(),
        page: query.page,
        limit: query.limit,
      })}`
    );
    return {
      users: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  setRole: async (
    userId: string,
    role: Extract<Role, "user" | "operator">
  ): Promise<AdminUserSummary> => {
    const response = await apiFetch<AdminUserSummary>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      { method: "PATCH", body: { role } }
    );
    return response.data;
  },

  setSuspension: async (
    userId: string,
    payload: { suspended: boolean; reason?: string }
  ): Promise<AdminUserSummary> => {
    const response = await apiFetch<AdminUserSummary>(
      `/admin/users/${encodeURIComponent(userId)}/suspension`,
      { method: "PATCH", body: payload }
    );
    return response.data;
  },

  /** Payment records for transaction oversight (non-clinical fields only). */
  listPayments: async (
    query: AdminPaymentQuery = {}
  ): Promise<AdminPaymentListResult> => {
    const response = await apiFetch<AdminPaymentRecord[]>(
      `/admin/payments${buildQuery({
        status: query.status,
        q: query.q?.trim(),
        page: query.page,
        limit: query.limit,
      })}`
    );
    return {
      payments: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  /** Recent admin, payment-view and receipt-download audit entries. */
  listAuditLogs: async (
    query: AdminAuditQuery = {}
  ): Promise<AdminAuditListResult> => {
    const response = await apiFetch<AdminAuditLogEntry[]>(
      `/admin/audit-logs${buildQuery({
        page: query.page,
        limit: query.limit,
      })}`
    );
    return {
      logs: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },
};
