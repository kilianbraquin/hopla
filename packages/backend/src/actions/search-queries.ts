import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { links, tasks } from "../database/schema.ts";
import { inJsonArray } from "./conditions.ts";
import { selectTaskSummaries } from "./task-summaries.ts";

const DEFAULT_FOUND_TASK_COUNT = 20;

export const findTasksInput = z.strictObject({
  query: z.string().trim().min(1),
  limit: z
    .int()
    .positive()
    .default(DEFAULT_FOUND_TASK_COUNT)
    .describe("Maximum number of tasks returned, the most recently modified first"),
});

function containsWholeWord(text: string, word: string): boolean {
  const wholeWord = new RegExp(
    String.raw`(?<![\p{L}\p{N}])${RegExp.escape(word)}(?![\p{L}\p{N}])`,
    "iu",
  );
  return wholeWord.test(text);
}

const TASK_REFERENCE = /^hopla#(?<taskId>\d+)$/i;

function parseTaskReference(query: string): number | null {
  const taskId = TASK_REFERENCE.exec(query)?.groups?.taskId;
  return taskId === undefined ? null : Number(taskId);
}

export function findTasks(database: Database, input: z.input<typeof findTasksInput>) {
  const { query, limit } = findTasksInput.parse(input);

  return database.transaction((transaction) => {
    const referencedTaskId = parseTaskReference(query);
    if (referencedTaskId !== null) {
      return selectTaskSummaries(transaction, eq(tasks.id, referencedTaskId));
    }

    // The lower() of SQLite only folds ASCII letters, which would miss "Épingler" for "épingler".
    const lowerCaseQuery = query.toLocaleLowerCase();
    const matchingTitleTaskIds = transaction
      .select({ taskId: tasks.id, title: tasks.title })
      .from(tasks)
      .all()
      .filter((task) => task.title.toLocaleLowerCase().includes(lowerCaseQuery))
      .map((task) => task.taskId);
    const matchingLinkTaskIds = transaction
      .select({ taskId: links.taskId, url: links.url })
      .from(links)
      .all()
      .filter((link) => containsWholeWord(link.url, query))
      .map((link) => link.taskId);

    return selectTaskSummaries(
      transaction,
      inJsonArray(tasks.id, [...matchingTitleTaskIds, ...matchingLinkTaskIds]),
      { limit },
    );
  });
}
