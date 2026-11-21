import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Parse a date string (YYYY-MM-DD) as a local date to avoid timezone issues.
 * Using new Date('2026-02-02') interprets as UTC midnight, which can shift 
 * to the previous day in local time for users west of UTC.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Format a Date object as a local date string (YYYY-MM-DD).
 * Using date.toISOString() converts to UTC, which can shift the date.
 */
export function formatLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get today's date as a local date string (YYYY-MM-DD).
 */
export function getTodayString(): string {
  return formatLocalDateString(new Date());
}

export function dateOnly(value?: string | null): string {
  if (!value) return "";
  return String(value).slice(0, 10);
}

export function formatClockTime(timeStr?: string | null): string {
  if (!timeStr) return "";
  const [hours, minutes] = String(timeStr).split(":");
  const hour = parseInt(hours, 10);
  if (Number.isNaN(hour)) return String(timeStr);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

export function employerDisplayName(profile?: {
  company_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
} | null): string {
  if (!profile) return "Unknown Employer";
  return (
    profile.company_name ||
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||
    "Unknown Employer"
  );
}
