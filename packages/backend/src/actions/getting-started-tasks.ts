import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import { CLIENT_ACTOR_ID } from "./actors.ts";
import {
  GETTING_STARTED_LOCALES,
  GETTING_STARTED_TASK_TEXTS,
} from "./getting-started-task-texts.ts";
import { insertTask } from "./tasks.ts";

// SQLite keeps the highest id it ever gave to a task, whether the task remains or not.
function hasEverHadTask(transaction: Transaction): boolean {
  const taskSequence = transaction.get(
    sql`select seq from sqlite_sequence where name = 'tasks' and seq > 0`,
  );
  return taskSequence !== undefined;
}

export const createGettingStartedTasksInput = z.strictObject({
  locale: z.enum(GETTING_STARTED_LOCALES),
  mcpServerUrl: z.url(),
});

export function createGettingStartedTasks(
  database: Database,
  input: z.input<typeof createGettingStartedTasksInput>,
): void {
  const { locale, mcpServerUrl } = createGettingStartedTasksInput.parse(input);
  const { agentConnection, workflowChoice, integrations } = GETTING_STARTED_TASK_TEXTS[locale];

  database.transaction((transaction) => {
    if (hasEverHadTask(transaction)) {
      return;
    }

    // A list shows the last created task first among the ones of a status.
    const orderedTasks = [
      { text: integrations, status: "BACKLOG" },
      { text: workflowChoice, status: "TODO" },
      { text: agentConnection, status: "TODO" },
    ] as const;
    for (const { text, status } of orderedTasks) {
      const taskId = insertTask(transaction, CLIENT_ACTOR_ID, { title: text.title, status });
      transaction
        .update(tasks)
        .set({ description: text.describe({ taskId, mcpServerUrl }) })
        .where(eq(tasks.id, taskId))
        .run();
    }
  });
}
