import type { TaskStatus } from "@/lib/api";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

const dayFormat = new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "short" });
const dayWithYearFormat = new Intl.DateTimeFormat(getLocale(), {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDay(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return (isThisYear ? dayFormat : dayWithYearFormat).format(date);
}

const relativeTimeFormat = new Intl.RelativeTimeFormat(getLocale(), { numeric: "auto" });
const timeFormat = new Intl.DateTimeFormat(getLocale(), { hour: "numeric", minute: "2-digit" });

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isToday(isoDateTime: string): boolean {
  return startOfDay(new Date(isoDateTime)).getTime() === startOfDay(new Date()).getTime();
}

export function formatCalendarDayAndTime(isoDateTime: string): string {
  const time = timeFormat.format(new Date(isoDateTime));
  return m.day_and_time({ day: formatDay(isoDateTime), time });
}

export function formatDayAndTime(isoDateTime: string): string {
  const time = timeFormat.format(new Date(isoDateTime));
  return isToday(isoDateTime)
    ? m.day_and_time({ day: relativeTimeFormat.format(0, "day"), time })
    : formatCalendarDayAndTime(isoDateTime);
}

const MILLISECONDS_IN_A_MINUTE = 60_000;
const MINUTES_IN_AN_HOUR = 60;
const MINUTES_IN_A_DAY = 24 * MINUTES_IN_AN_HOUR;
const LONGEST_ELAPSED_TIME_IN_DAYS = 30;

function countElapsedMinutes(isoDateTime: string): number {
  return Math.floor((Date.now() - new Date(isoDateTime).getTime()) / MILLISECONDS_IN_A_MINUTE);
}

function formatElapsedTime(isoDateTime: string): string {
  const elapsedMinutes = countElapsedMinutes(isoDateTime);
  if (elapsedMinutes > LONGEST_ELAPSED_TIME_IN_DAYS * MINUTES_IN_A_DAY) {
    return m.elapsed_over_days({ count: LONGEST_ELAPSED_TIME_IN_DAYS });
  }
  if (elapsedMinutes >= MINUTES_IN_A_DAY) {
    return m.elapsed_days({ count: Math.floor(elapsedMinutes / MINUTES_IN_A_DAY) });
  }
  if (elapsedMinutes >= MINUTES_IN_AN_HOUR) {
    return m.elapsed_hours({ count: Math.floor(elapsedMinutes / MINUTES_IN_AN_HOUR) });
  }
  return m.elapsed_minutes({ count: elapsedMinutes });
}

export function formatElapsedTimeAgo(isoDateTime: string): string {
  return countElapsedMinutes(isoDateTime) < 1
    ? m.elapsed_just_now()
    : m.elapsed_ago({ elapsed: formatElapsedTime(isoDateTime) });
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: m.status_backlog(),
  TODO: m.status_todo(),
  IN_PROGRESS: m.status_in_progress(),
  DONE: m.status_done(),
  CANCELED: m.status_canceled(),
};

export const ARCHIVED_STATUSES: TaskStatus[] = ["DONE", "CANCELED"];
