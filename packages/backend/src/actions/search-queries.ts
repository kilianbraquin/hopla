import { eq, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { links, tasks } from "../database/schema.ts";
import { containsText, inJsonArray, matchesEveryWord } from "./conditions.ts";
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

function createWholeWordPattern(word: string): RegExp {
  return new RegExp(String.raw`(?<![\p{L}\p{N}])${RegExp.escape(word)}(?![\p{L}\p{N}])`, "iu");
}

const TASK_REFERENCE = /^hopla#(?<taskId>\d+)$/i;

function parseTaskReference(query: string): number | null {
  const taskId = TASK_REFERENCE.exec(query)?.groups?.taskId;
  return taskId === undefined ? null : Number(taskId);
}

function hasTitleOrLinkWithWord(
  taskLinks: { taskId: number; url: string }[],
  word: string,
): SQL | undefined {
  const wholeWordPattern = createWholeWordPattern(word);
  const matchingLinkTaskIds = taskLinks
    .filter((link) => wholeWordPattern.test(link.url))
    .map((link) => link.taskId);
  return or(containsText(tasks.title, word), inJsonArray(tasks.id, matchingLinkTaskIds));
}

export function findTasks(database: Database, input: z.input<typeof findTasksInput>) {
  const { query, limit } = findTasksInput.parse(input);

  return database.transaction((transaction) => {
    const referencedTaskId = parseTaskReference(query);
    if (referencedTaskId !== null) {
      return selectTaskSummaries(transaction, eq(tasks.id, referencedTaskId));
    }

    const taskLinks = transaction
      .select({ taskId: links.taskId, url: links.url })
      .from(links)
      .all();

    return selectTaskSummaries(
      transaction,
      matchesEveryWord(query, (word) => hasTitleOrLinkWithWord(taskLinks, word)),
      { limit },
    );
  });
}
