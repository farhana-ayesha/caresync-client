import {
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "heart-pulse": HeartPulse,
  brain: Brain,
  baby: Baby,
  sparkles: Sparkles,
  bone: Bone,
  stethoscope: Stethoscope,
};

interface DepartmentIconProps {
  icon: string;
  className?: string;
}

/** Maps the short icon key stored on a department to a Lucide icon. */
export function DepartmentIcon({ icon, className }: DepartmentIconProps) {
  const Icon = ICONS[icon] ?? Stethoscope;
  return <Icon className={className} aria-hidden="true" />;
}
