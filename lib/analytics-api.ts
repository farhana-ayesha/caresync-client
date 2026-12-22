import { apiFetch } from "@/lib/api";
import type { OperatorAnalytics } from "@/types/analytics";

export const analyticsApi = {
  /** The logged-in operator's earnings, appointment volume and rating stats. */
  operator: async (): Promise<OperatorAnalytics> => {
    const response = await apiFetch<OperatorAnalytics>("/analytics/operator");
    return response.data;
  },
};
