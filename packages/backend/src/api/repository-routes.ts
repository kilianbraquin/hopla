import { Hono } from "hono";
import type { Database } from "../database/client.ts";
import { readMachineRepositories, type MachineRepositories } from "../repositories/repositories.ts";

export function createRepositoryRoutes(
  database: Database,
  readRepositories: () => Promise<MachineRepositories> = () => readMachineRepositories(database),
) {
  return new Hono().get("/repositories", async (context) =>
    context.json(await readRepositories(), 200),
  );
}
