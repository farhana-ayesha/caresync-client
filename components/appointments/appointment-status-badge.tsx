import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/types/appointments";

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  pending: { label: "Pending payment", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "success" },
  "in-progress": { label: "In progress", variant: "info" },
  completed: { label: "Completed", variant: "default" },
  cancelled: { label: "Cancelled", variant: "danger" },
};

/** Coloured pill showing an appointment's current status. */
export function AppointmentStatusBadge({
  status,
}: {
  status: AppointmentStatus;
}) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
