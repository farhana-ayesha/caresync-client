import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { PatientOverview } from "@/components/dashboard/patient-overview";

export const metadata: Metadata = {
  title: "Patient Dashboard",
};

export default function PatientDashboardPage() {
  return (
    <RequireAuth role="user">
      <PatientOverview />
    </RequireAuth>
  );
}
