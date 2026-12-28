import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import {
  GETTING_STARTED_LOCALES,
  GETTING_STARTED_TASK_TEXTS,
} from "./getting-started-task-texts.ts";
import { requireActor } from "./lookups.ts";
import { actorIdSchema } from "./schemas.ts";
import { insertTask } from "./tasks.ts";

// SQLite keeps the highest id it ever gave to a task, whether the task remains or not.
function hasEverHadTask(transaction: Transaction): boolean {
  const taskSequence = transaction.get(
    sql`select seq from sqlite_sequence where name = 'tasks' and seq > 0`,
  );
  return taskSequence !== undefined;
}

export const createGettingStartedTasksInput = z.strictObject({
  actorId: actorIdSchema,
  locale: z.enum(GETTING_STARTED_LOCALES),
  mcpServerUrl: z.url(),
});

export function createGettingStartedTasks(
  database: Database,
  input: z.input<typeof createGettingStartedTasksInput>,
): void {
  const { actorId, locale, mcpServerUrl } = createGettingStartedTasksInput.parse(input);
  const { agentSetup, integrations, applicationInstallation } = GETTING_STARTED_TASK_TEXTS[locale];

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    if (hasEverHadTask(transaction)) {
      return;
    }

    // Every sorting by date shows the last created task first: the tasks are numbered in the order
    // of the list, so each one is dated before the previous one.
    const firstTaskTimestamp = Date.now();
    const agentSetupTaskId = insertTask(
      transaction,
      actorId,
      { title: agentSetup.title, status: "NEXT" },
      new Date(firstTaskTimestamp),
    );
    transaction
      .update(tasks)
      .set({ description: agentSetup.describe({ taskId: agentSetupTaskId, mcpServerUrl }) })
      .where(eq(tasks.id, agentSetupTaskId))
      .run();
    insertTask(
      transaction,
      actorId,
      { ...integrations, status: "BACKLOG" },
      new Date(firstTaskTimestamp - 1),
    );
    insertTask(
      transaction,
      actorId,
      { ...applicationInstallation, status: "BACKLOG" },
      new Date(firstTaskTimestamp - 2),
    );
  });
}
