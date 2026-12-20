import { expect, test } from "vitest";
import { BUSY_TIMEOUT_IN_MILLISECONDS, openDatabase } from "../src/database/client.ts";

test("migrations create every table from an empty database", () => {
  const database = openDatabase(":memory:");

  const tableNames = database.$client
    .prepare("select name from sqlite_master where type = 'table'")
    .all()
    .map((row) => row.name);

  expect(tableNames).toEqual(
    expect.arrayContaining([
      "tasks",
      "links",
      "projects",
      "tags",
      "task_tags",
      "actors",
      "task_actors",
    ]),
  );
  expect(tableNames).not.toContain("subtasks");
});

test("foreign keys are enforced", () => {
  const database = openDatabase(":memory:");

  expect(database.$client.prepare("pragma foreign_keys").get()).toEqual({ foreign_keys: 1 });
});

test("a write waits for the lock of another connection rather than failing at once", () => {
  const database = openDatabase(":memory:");

  expect(database.$client.prepare("pragma busy_timeout").get()).toEqual({
    timeout: BUSY_TIMEOUT_IN_MILLISECONDS,
  });
});
