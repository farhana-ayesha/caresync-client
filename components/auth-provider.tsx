"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { ApiError, setCsrfToken } from "@/lib/api";
import {
  authApi,
  type LoginPayload,
  type RegisterPayload,
} from "@/lib/auth-api";
import type { AuthSession, PublicUser } from "@/types/api";

interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<PublicUser>;
  register: (payload: RegisterPayload) => Promise<PublicUser>;
  loginWithGoogle: (credential: string) => Promise<PublicUser>;
  logout: () => Promise<void>;
  updateUser: (user: PublicUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_QUERY_KEY = ["auth", "me"] as const;

/**
 * Holds the logged-in user for the whole app.
 * On first load it asks the backend who is logged in (the HttpOnly cookie is
 * sent automatically through the same-origin /api proxy) and stores the CSRF
 * token returned by the server in sessionStorage for later mutations.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async (): Promise<PublicUser | null> => {
      try {
        const response = await authApi.me();
        setCsrfToken(response.data.csrfToken);
        return response.data.user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setCsrfToken(null);
          return null;
        }
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const applySession = useCallback(
    (session: AuthSession): PublicUser => {
      setCsrfToken(session.csrfToken);
      queryClient.setQueryData(AUTH_QUERY_KEY, session.user);
      return session.user;
    },
    [queryClient]
  );

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authApi.login(payload);
      return applySession(response.data);
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await authApi.register(payload);
      return applySession(response.data);
    },
    [applySession]
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      const response = await authApi.google(credential);
      return applySession(response.data);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the server session has already expired, clear local state.
    } finally {
      setCsrfToken(null);
      // Drop any cached private data from the previous user.
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      toast.success("You have been logged out");
    }
  }, [queryClient]);

  const updateUser = useCallback(
    (user: PublicUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
    },
    [queryClient]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: data ?? null,
      isLoading,
      login,
      register,
      loginWithGoogle,
      logout,
      updateUser,
    }),
    [data, isLoading, login, register, loginWithGoogle, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
