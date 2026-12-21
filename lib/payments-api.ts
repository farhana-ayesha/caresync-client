import { apiFetch, ApiError } from "@/lib/api";
import type { ApiEnvelope, FieldError, PaginationMeta } from "@/types/api";
import type {
  PaymentInitResult,
  PaymentListQuery,
  PaymentListResult,
  PublicPayment,
} from "@/types/payments";

function buildPaymentQuery(query: PaymentListQuery): string {
  const params = new URLSearchParams();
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

export const paymentsApi = {
  /**
   * Starts (or reuses) a hosted SSLCommerz checkout for one of the patient's
   * pending appointments. The returned gatewayUrl is where the browser goes
   * next to complete the payment.
   */
  initiate: async (appointmentId: string): Promise<PaymentInitResult> => {
    const response = await apiFetch<PaymentInitResult>("/payments/init", {
      method: "POST",
      body: { appointmentId },
    });
    return response.data;
  },

  /** The logged-in patient's payment history, newest first. */
  list: async (query: PaymentListQuery = {}): Promise<PaymentListResult> => {
    const response = await apiFetch<PublicPayment[]>(
      `/payments${buildPaymentQuery(query)}`
    );
    return {
      payments: response.data,
      meta: response.meta ?? fallbackMeta(response.data.length),
    };
  },

  get: async (paymentId: string): Promise<PublicPayment> => {
    const response = await apiFetch<PublicPayment>(
      `/payments/${encodeURIComponent(paymentId)}`
    );
    return response.data;
  },

  /**
   * Downloads the PDF receipt for a paid payment and asks the browser to save
   * it. Errors come back as JSON even though a success is a PDF stream, so
   * this cannot use `apiFetch` directly.
   */
  downloadReceipt: async (paymentId: string): Promise<void> => {
    let response: Response;
    try {
      response = await fetch(
        `/api/payments/${encodeURIComponent(paymentId)}/receipt`,
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        }
      );
    } catch {
      throw new ApiError(
        "Could not download the receipt. Please check your connection and try again.",
        0,
        "NETWORK_ERROR"
      );
    }

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | (Partial<ApiEnvelope<null>> & { code?: string; errors?: FieldError[] })
        | null;
      throw new ApiError(
        payload?.message || "Could not download the receipt. Please try again.",
        response.status,
        payload?.code,
        payload?.errors
      );
    }

    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const match = /filename="([^"]+)"/i.exec(disposition);
    const filename =
      match?.[1]?.replace(/[\\/]/g, "") || `caresync-receipt-${paymentId}.pdf`;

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
