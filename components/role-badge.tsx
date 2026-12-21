import { Badge } from "@/components/ui/badge";
import { roleLabel } from "@/lib/auth";
import type { Role } from "@/types/api";

export function RoleBadge({ role }: { role: Role }) {
  const variant =
    role === "admin" ? "warning" : role === "operator" ? "info" : "default";
  return <Badge variant={variant}>{roleLabel(role)}</Badge>;
}
