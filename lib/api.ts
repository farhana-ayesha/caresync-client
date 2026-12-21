import type { ApiEnvelope, FieldError } from "@/types/api";

const CSRF_STORAGE_KEY = "caresync_csrf";

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: FieldError[];

  constructor(
    message: string,
    status: number,
    code?: string,
    errors?: FieldError[]
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function getCsrfToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(CSRF_STORAGE_KEY);
}

export function setCsrfToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.sessionStorage.setItem(CSRF_STORAGE_KEY, token);
  } else {
    window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

const RETRYABLE_STATUSES = new Set([502, 503, 504]);

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Small fetch wrapper for the CareSync API.
 * All requests go to the same-origin `/api` proxy (Next.js rewrite -> Express),
 * so cookies are first-party. Mutations include the CSRF token when present.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const { body, headers, method = "GET", ...rest } = options;
  const url = path.startsWith("/api") ? path : `/api${path}`;
  const upperMethod = method.toUpperCase();

  const finalHeaders = new Headers(headers);
  let requestBody: BodyInit | undefined;

  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(upperMethod)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) finalHeaders.set("X-CSRF-Token", csrfToken);
  }

  const attempts = upperMethod === "GET" ? 2 : 1;
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...rest,
        method: upperMethod,
        headers: finalHeaders,
        body: requestBody,
        credentials: "same-origin",
      });

      if (attempt < attempts && RETRYABLE_STATUSES.has(response.status)) {
        await wait(800);
        continue;
      }

      const payload = (await response.json().catch(() => null)) as
        | (Partial<ApiEnvelope<T>> & { code?: string; errors?: FieldError[] })
        | null;

      if (!response.ok || !payload?.success) {
        throw new ApiError(
          payload?.message || "Something went wrong. Please try again.",
          response.status,
          payload?.code,
          payload?.errors
        );
      }

      return {
        success: true,
        message: payload.message ?? "OK",
        data: payload.data as T,
        meta: payload.meta,
      };
    } catch (error) {
      lastError = error;
      if (error instanceof ApiError) throw error;
    }
  }

  if (lastError instanceof ApiError) throw lastError;
  throw new ApiError(
    "Unable to reach the CareSync server. Please check your connection and try again.",
    0,
    "NETWORK_ERROR"
  );
}
