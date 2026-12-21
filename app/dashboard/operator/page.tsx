import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { OperatorOverview } from "@/components/dashboard/operator-overview";

export const metadata: Metadata = {
  title: "Operator Dashboard",
};

export default function OperatorDashboardPage() {
  return (
    <RequireAuth role="operator">
      <OperatorOverview />
    </RequireAuth>
  );
}
