import { toLocalIsoDay } from "@hopla/backend/local-iso-day";
import type { WaitingFor } from "@/lib/api";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

const dayFormat = new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "short" });
const dayWithYearFormat = new Intl.DateTimeFormat(getLocale(), {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatWithYearUnlessCurrent(
  date: Date,
  format: Intl.DateTimeFormat,
  formatWithYear: Intl.DateTimeFormat,
): string {
  const isInCurrentYear = date.getFullYear() === new Date().getFullYear();
  const day = (isInCurrentYear ? format : formatWithYear).format(date);
  // French writes the first day of a month as an ordinal, which Intl does not.
  return day.replace(/^1(?=\s)/, "1er");
}

export function formatDay(isoDateTime: string): string {
  return formatWithYearUnlessCurrent(new Date(isoDateTime), dayFormat, dayWithYearFormat);
}

const longDayFormat = new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long" });
const longDayWithYearFormat = new Intl.DateTimeFormat(getLocale(), {
  day: "numeric",
  month: "long",
  year: "numeric",
});

// A day without a time would be read as midnight in UTC, which is the day before in America.
export function parseLocalIsoDay(isoDay: string): Date {
  return new Date(`${isoDay}T00:00`);
}

export function formatLongDay(isoDay: string): string {
  return formatWithYearUnlessCurrent(
    parseLocalIsoDay(isoDay),
    longDayFormat,
    longDayWithYearFormat,
  );
}

function formatSinceDay(isoDay: string, today: string): string {
  return isoDay === today ? m.since_today() : m.since_day({ day: formatLongDay(isoDay) });
}

export function formatReasonToResume(waitingFor: WaitingFor, today: string): string {
  return waitingFor.kind === "date"
    ? formatSinceDay(waitingFor.date, today)
    : m.no_awaited_task_left();
}

export function formatReadyToResume(waitingFor: WaitingFor, today: string): string {
  const separator = waitingFor.kind === "date" ? " " : ", ";
  return `${m.ready_to_resume()}${separator}${formatReasonToResume(waitingFor, today)}`;
}

const relativeTimeFormat = new Intl.RelativeTimeFormat(getLocale(), { numeric: "auto" });
const timeFormat = new Intl.DateTimeFormat(getLocale(), { hour: "numeric", minute: "2-digit" });

export function formatDayAndTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const isToday = toLocalIsoDay(date) === toLocalIsoDay(new Date());
  const day = isToday ? relativeTimeFormat.format(0, "day") : formatDay(isoDateTime);
  return m.day_and_time({ day, time: timeFormat.format(date) });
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
