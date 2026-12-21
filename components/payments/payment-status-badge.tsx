import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { PaymentStatus } from "@/types/payments";

const STATUS_CONFIG: Record<
  PaymentStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  pending: { label: "Pending", variant: "warning" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "outline" },
};

/** Coloured pill showing a payment's current status. */
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
