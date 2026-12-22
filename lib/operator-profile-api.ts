import { apiFetch } from "@/lib/api";
import type {
  OperatorDoctorProfile,
  OperatorDoctorProfileInput,
} from "@/types/operator-profile";

export const operatorProfileApi = {
  /**
   * The logged-in operator's doctor profile, or null before it is created.
   */
  get: async (): Promise<OperatorDoctorProfile | null> => {
    const response = await apiFetch<{ profile: OperatorDoctorProfile | null }>(
      "/operator/profile"
    );
    return response.data.profile;
  },

  /**
   * Creates or updates the operator's doctor profile. New or edited profiles
   * are submitted to the admin verification queue automatically.
   */
  save: async (
    input: OperatorDoctorProfileInput
  ): Promise<OperatorDoctorProfile> => {
    const response = await apiFetch<{ profile: OperatorDoctorProfile }>(
      "/operator/profile",
      { method: "PUT", body: input }
    );
    return response.data.profile;
  },
};
