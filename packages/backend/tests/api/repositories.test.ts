import { expect, test } from "vitest";
import { createRepositoryRoutes } from "../../src/api/repository-routes.ts";
import { openTestDatabase } from "../test-database.ts";

test("GET /repositories returns the repositories of the machine and its home directory", async () => {
  const machineRepositories = {
    homeDirectory: "/Users/sam",
    repositories: [{ name: "sam/player", path: "/Users/sam/Repos/player" }],
  };
  const routes = createRepositoryRoutes(openTestDatabase(), async () => machineRepositories);

  const response = await routes.request("/repositories");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(machineRepositories);
});
