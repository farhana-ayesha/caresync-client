import { ApiError } from "@/lib/api";

export interface FormErrorDetails {
  message: string;
  fieldErrors: Record<string, string>;
}

/** Turns an API error into a general message plus per-field messages. */
export function getFormErrorDetails(error: unknown): FormErrorDetails {
  if (error instanceof ApiError) {
    const fieldErrors: Record<string, string> = {};
    for (const item of error.errors ?? []) {
      fieldErrors[item.field] = item.message;
    }
    return { message: error.message, fieldErrors };
  }
  return {
    message: "Something went wrong. Please try again.",
    fieldErrors: {},
  };
}
