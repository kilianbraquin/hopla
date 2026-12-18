import { getTask } from "../../src/actions/task-queries.ts";
import type { Database } from "../../src/database/client.ts";

export function actorIdsThatChangedTask(database: Database, taskId: number): string[] {
  return getTask(database, { taskId })
    .actors.filter((actor) => actor.hasChangedTask)
    .map((actor) => actor.id);
}
