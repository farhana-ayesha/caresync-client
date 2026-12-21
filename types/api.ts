export type Role = "user" | "operator" | "admin";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  provider: "credentials" | "google";
  profileImage: string | null;
  phone: string | null;
  bio: string | null;
  isComplianceAdmin: boolean;
  createdAt: string;
}

export interface AuthSession {
  user: PublicUser;
  csrfToken: string;
}
