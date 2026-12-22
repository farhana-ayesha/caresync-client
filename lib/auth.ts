import type { CancellationReason, SlotMode } from "@/types/appointments";
import type { Role } from "@/types/api";

/** The dashboard each role should land on after login. */
export function dashboardPathFor(role: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/patient";
}

/**
 * Allows only same-site relative paths as a post-login destination.
 * Rejects full URLs and protocol-relative paths to prevent open redirects.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.startsWith("/login") || value.startsWith("/register")) return null;
  return value;
}

/** Where to send a user after login or registration. */
export function postAuthPath(role: Role, nextPath?: string | null): string {
  return safeNextPath(nextPath) ?? dashboardPathFor(role);
}

export const appointmentModeLabels: Record<SlotMode, string> = {
  "in-person": "In-person visit",
  online: "Online consultation",
};

export const cancellationReasonLabels: Record<CancellationReason, string> = {
  user_cancelled: "Cancelled by you",
  payment_failed: "Payment failed",
  payment_cancelled: "Payment cancelled",
  hold_expired: "Payment hold expired",
};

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
  return { label: "Verification Queue", href: "/dashboard/admin#verification" };
}
