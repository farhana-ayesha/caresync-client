export interface MonthlyAppointmentVolume {
  /** Consultation month formatted as YYYY-MM. */
  month: string;
  appointments: number;
  completed: number;
  cancelled: number;
  revenue: number;
}

/** Response of GET /api/analytics/operator. */
export interface OperatorAnalytics {
  doctorId: string;
  doctorName: string;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  totalRevenue: number;
  averageRating: number;
  ratingCount: number;
  monthlyVolume: MonthlyAppointmentVolume[];
}
