import type { Role } from "@/types/api";

/** The dashboard each role should land on after login. */
export function dashboardPathFor(role: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/patient";
}

export function roleLabel(role: Role): string {
  if (role === "admin") return "Admin";
  if (role === "operator") return "Operator";
  return "Patient";
}

/** Role-specific second item in the account menu. */
export function dashboardShortcutFor(
  role: Role
): { label: string; href: string } | null {
  if (role === "user") {
    return { label: "My Appointments", href: "/dashboard/patient#appointments" };
  }
  if (role === "operator") {
    return { label: "Schedule Queue", href: "/dashboard/operator#queue" };
  }
  return null;
}
