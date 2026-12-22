/** Formats a number as Bangladeshi Taka, e.g. 1200 -> "৳1,200". */
export function formatCurrency(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

/** Formats a rating average such as 4.9, or "New" when nobody has rated yet. */
export function formatRating(average: number, count: number): string {
  if (count === 0 || average === 0) return "New";
  return average.toFixed(1);
}

/** Formats a date string as "21 December 2026". */
export function formatDate(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Formats a "YYYY-MM-DD" date as "Monday, 21 December 2026". */
export function formatSlotDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Formats a 24-hour "HH:mm" time as "4:30 PM". */
export function formatTime(time: string): string {
  const [hourText, minuteText] = time.split(":");
  const hour = Number(hourText ?? 0);
  const minute = minuteText ?? "00";
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${suffix}`;
}

/**
 * Formats an instant (ISO string or Date) in Bangladesh time, e.g.
 * "21 Dec 2026, 4:45 PM".
 */
export function formatDateTime(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  });
}

/** Short calendar pieces for a "YYYY-MM-DD" date, e.g. { weekday: "Mon", day: "22", month: "Dec" }. */
export function getSlotDateParts(dateString: string): {
  weekday: string;
  day: string;
  month: string;
  monthLong: string;
  year: string;
} {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  return {
    weekday: date.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    day: date.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" }),
    month: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
    monthLong: date.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }),
    year: date.toLocaleDateString("en-GB", { year: "numeric", timeZone: "UTC" }),
  };
}

/** Formats a "YYYY-MM-DD" date as "Mon, 22 Dec 2026". */
export function formatSlotDateShort(dateString: string): string {
  const parts = getSlotDateParts(dateString);
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

/** Formats a "YYYY-MM" month key as "January 2026". */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
  return date.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
