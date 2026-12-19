import { expect, test } from "vitest";
import rootPackage from "../../../../package.json" with { type: "json" };
import { openApiWithSampleTasks } from "./sample-api.ts";

test("GET /api/version answers the version of the root package", async () => {
  const { get } = openApiWithSampleTasks();

  const response = await get("/api/version");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ version: rootPackage.version });
});
