import { apiFetch } from "@/lib/api";
import type { AuthSession, PublicUser, Role } from "@/types/api";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, "admin">;
  profileImage?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  bio?: string;
  profileImage?: string;
}

export const authApi = {
  me: () => apiFetch<AuthSession>("/auth/me"),
  login: (payload: LoginPayload) =>
    apiFetch<AuthSession>("/auth/login", { method: "POST", body: payload }),
  register: (payload: RegisterPayload) =>
    apiFetch<AuthSession>("/auth/register", { method: "POST", body: payload }),
  google: (credential: string) =>
    apiFetch<AuthSession>("/auth/google", {
      method: "POST",
      body: { credential },
    }),
  logout: () => apiFetch<null>("/auth/logout", { method: "POST" }),
};

export const usersApi = {
  updateProfile: (payload: UpdateProfilePayload) =>
    apiFetch<{ user: PublicUser }>("/users/me", {
      method: "PATCH",
      body: payload,
    }),
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiFetch<{ url: string }>("/uploads/image", {
      method: "POST",
      body: formData,
    });
  },
};
