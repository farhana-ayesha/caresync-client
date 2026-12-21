import type { PaginationMeta } from "@/types/api";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in-progress",
  "completed",
  "cancelled",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export type AppointmentScope = "all" | "upcoming" | "past";

export type CancellationReason =
  | "user_cancelled"
  | "payment_failed"
  | "payment_cancelled"
  | "hold_expired";

export type SlotMode = "in-person" | "online";

/** An available consultation slot shown on a doctor's profile. */
export interface PublicSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
}

export interface AppointmentDoctor {
  id: string;
  name: string;
  profileImage: string | null;
  specialization: string;
  department: {
    name: string;
    slug: string;
  };
  clinicName: string;
  clinicAddress: string;
  city: string;
  area: string | null;
  licenseNumber: string;
}

export interface AppointmentPatient {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
}

export interface PublicAppointment {
  id: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: SlotMode;
  fee: number;
  symptoms: string;
  status: AppointmentStatus;
  paymentStatus: "unpaid" | "paid";
  cancellationReason: CancellationReason | null;
  holdExpiresAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  doctor: AppointmentDoctor;
  /** Only present when the treating doctor (operator) views the booking. */
  patient?: AppointmentPatient;
}

export interface AppointmentListQuery {
  scope?: AppointmentScope;
  status?: AppointmentStatus;
  page?: number;
  limit?: number;
}

export interface AppointmentListResult {
  appointments: PublicAppointment[];
  meta: PaginationMeta;
}
