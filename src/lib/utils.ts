import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns the last day of a month as YYYY-MM-DD, timezone-safe.
 * Avoids the .toISOString() timezone bug where local midnight
 * rolls back a day when converted to UTC on servers east of UTC.
 */
export function lastDayOfMonth(yearMonthStr: string): string {
  const [y, m] = yearMonthStr.split("-").map(Number);
  const d = new Date(y, m, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
