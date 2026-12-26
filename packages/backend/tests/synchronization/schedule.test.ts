import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { isSynchronizationDue } from "../../src/synchronization/schedule.ts";

const NOW = new Date("2026-03-01T09:00:00Z");

function secondsAgo(count: number): Date {
  return new Date(NOW.getTime() - count * 1000);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

test("a synchronization is due until one finished", () => {
  expect(isSynchronizationDue(null)).toBe(true);
});

test("a synchronization is due before the last one is five minutes old at the next check", () => {
  const statuses = { github: "synchronized", jira: "synchronized" } as const;

  expect(isSynchronizationDue({ finishedAt: secondsAgo(239), ...statuses })).toBe(false);
  expect(isSynchronizationDue({ finishedAt: secondsAgo(241), ...statuses })).toBe(true);
});

test("a synchronization is due at once after one that could not reach a service", () => {
  expect(
    isSynchronizationDue({
      finishedAt: secondsAgo(1),
      github: "synchronized",
      jira: "unreachable",
    }),
  ).toBe(true);
});

test.each(["failed", "refused", "apiTokenMissing"] as const)(
  "a synchronization whose service is %s is not due sooner",
  (jira) => {
    expect(isSynchronizationDue({ finishedAt: secondsAgo(60), github: "synchronized", jira })).toBe(
      false,
    );
  },
);
