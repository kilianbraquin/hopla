import { beforeEach, expect, test } from "vitest";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createApp } from "../../src/app.ts";
import type { Database } from "../../src/database/client.ts";
import { TEST_HOST } from "../test-app.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

async function postGettingStartedTasks(body: unknown): Promise<Response> {
  return createApp(database).request(`http://${TEST_HOST}/api/getting-started-tasks`, {
    method: "POST",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("POST /api/getting-started-tasks creates the tasks with the address of the MCP server on the origin of the request", async () => {
  const response = await postGettingStartedTasks({ locale: "en" });

  expect(response.status).toBe(204);
  const descriptions = listTasks(database, {}).map(
    (task) => getTask(database, { taskId: task.id }).description,
  );
  expect(descriptions).toHaveLength(3);
  expect(descriptions).toContainEqual(expect.stringContaining(`http://${TEST_HOST}/mcp`));
});

test("POST /api/getting-started-tasks answers 204 and creates nothing the second time", async () => {
  await postGettingStartedTasks({ locale: "en" });

  const response = await postGettingStartedTasks({ locale: "fr" });

  expect(response.status).toBe(204);
  expect(listTasks(database, {})).toHaveLength(3);
});

test("POST /api/getting-started-tasks refuses a language the interface does not have", async () => {
  const response = await postGettingStartedTasks({ locale: "de" });

  expect(response.status).toBe(400);
  expect(listTasks(database, {})).toEqual([]);
});
