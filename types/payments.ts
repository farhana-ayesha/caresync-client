import type { PaginationMeta } from "@/types/api";
import type { AppointmentStatus, SlotMode } from "@/types/appointments";

export const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface PaymentDoctor {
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

/** Non-clinical appointment details attached to a payment. */
export interface PaymentAppointment {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: SlotMode;
  fee: number;
  status: AppointmentStatus;
  doctor: PaymentDoctor;
}

export interface PaymentPatient {
  id: string;
  name: string;
  email: string;
}

export interface PublicPayment {
  id: string;
  tranId: string;
  amount: number;
  currency: "BDT";
  provider: "sslcommerz";
  status: PaymentStatus;
  receiptNumber: string | null;
  paymentMethod: string | null;
  gatewayStatus: string | null;
  bankTranId: string | null;
  valId: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  appointment: PaymentAppointment;
  /** Only present when an admin views a payment for oversight. */
  patient?: PaymentPatient;
}

/** Response of POST /api/payments/init. */
export interface PaymentInitResult {
  paymentId: string;
  tranId: string;
  amount: number;
  currency: "BDT";
  gatewayUrl: string;
}

export interface PaymentListQuery {
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}

export interface PaymentListResult {
  payments: PublicPayment[];
  meta: PaginationMeta;
}
