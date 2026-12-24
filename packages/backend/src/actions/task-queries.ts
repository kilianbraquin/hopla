import { and, desc, eq, gte, inArray, isNull, like, notInArray, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { actors, links, taskActors, tasks, taskTags } from "../database/schema.ts";
import { findGithubPullRequest } from "../links/addresses.ts";
import {
  containsText,
  containsUrlPart,
  inJsonArray,
  isTaskActive,
  isTaskArchived,
} from "./conditions.ts";
import { TaskNotFoundError } from "./errors.ts";
import { selectLinkChecks, selectLinkStatuses } from "./link-observations.ts";
import { requireProject, requireTag, requireTask } from "./lookups.ts";
import { dateTimeSchema, idSchema, statusSchema, taskSortingSchema } from "./schemas.ts";
import { selectTaskSummaries } from "./task-summaries.ts";

export const getTaskInput = z.strictObject({ taskId: idSchema });

export function getTask(database: Database, input: z.input<typeof getTaskInput>) {
  const { taskId } = getTaskInput.parse(input);

  return database.transaction((transaction) => {
    const [task] = selectTaskSummaries(transaction, eq(tasks.id, taskId));
    if (task === undefined) {
      throw new TaskNotFoundError(taskId);
    }
    const { description } = requireTask(transaction, taskId);

    const actorsOfTask = transaction
      .select({
        id: actors.id,
        tool: actors.tool,
        sessionId: actors.sessionId,
        hasChangedTask: taskActors.hasChangedTask,
        lastActivityAt: taskActors.lastActivityAt,
      })
      .from(taskActors)
      .innerJoin(actors, eq(actors.id, taskActors.actorId))
      .where(eq(taskActors.taskId, taskId))
      .orderBy(desc(taskActors.lastActivityAt))
      .all();

    return {
      ...task,
      description,
      actors: actorsOfTask,
      linkStatuses: selectLinkStatuses(transaction, taskId),
      linkChecks: selectLinkChecks(transaction, taskId),
    };
  });
}

function carriesOneOfTags(transaction: Transaction, tagIds: number[]): SQL {
  return inArray(
    tasks.id,
    transaction
      .select({ taskId: taskTags.taskId })
      .from(taskTags)
      .where(inArray(taskTags.tagId, tagIds)),
  );
}

function carriesNoTag(transaction: Transaction): SQL {
  return notInArray(tasks.id, transaction.select({ taskId: taskTags.taskId }).from(taskTags));
}

// Parsing the address of every link, archived tasks included, takes longer than reading them: only
// a link whose path holds the pull segment, then its number, can lead to it, with an empty segment
// between them or not.
function hasPullRequestLink(transaction: Transaction, pullRequestNumber: number): SQL {
  const taskIds = transaction
    .select({ taskId: links.taskId, url: links.url })
    .from(links)
    .where(like(links.url, `%/pull/%${pullRequestNumber}%`))
    .all()
    .filter((link) => findGithubPullRequest(link.url)?.number === pullRequestNumber)
    .map((link) => link.taskId);
  return inJsonArray(tasks.id, taskIds);
}

function hasTitleOrLinkWithText(transaction: Transaction, text: string): SQL | undefined {
  return or(
    containsText(tasks.title, text),
    inArray(
      tasks.id,
      transaction
        .select({ taskId: links.taskId })
        .from(links)
        .where(containsUrlPart(links.url, text)),
    ),
  );
}

function matchesEveryWord(transaction: Transaction, query: string): SQL | undefined {
  const words = query.split(/\s+/);
  return and(...words.map((word) => hasTitleOrLinkWithText(transaction, word)));
}

export const listTasksInput = z.strictObject({
  archived: z.boolean().optional(),
  projectId: idSchema.optional(),
  tagId: idSchema.optional(),
  updatedSince: dateTimeSchema.optional(),
  anyOfStatuses: z
    .array(statusSchema)
    .optional()
    .describe('Statuses: keeps the tasks that have one of them, for example ["BACKLOG", "TODO"]'),
  anyOfProjectIds: z
    .array(idSchema.nullable())
    .optional()
    .describe(
      "Ids of projects, from listProjects, or null for the tasks without a project: keeps the tasks that match one of them, for example [3, null] for the tasks of project 3 and the tasks without a project",
    ),
  anyOfTagIds: z
    .array(idSchema.nullable())
    .optional()
    .describe(
      "Ids of tags, from listTags, or null for the tasks without a tag: keeps the tasks that match one of them, for example [3, null] for the tasks that carry tag 3 and the tasks without a tag",
    ),
  pullRequestNumber: idSchema
    .optional()
    .describe(
      "Number of a GitHub pull request: keeps the tasks with a link to a pull request of that number, in any repository",
    ),
  query: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Words, whole or in part: keeps the tasks that have each of them in their title or in one of their links, whatever the case and the accents",
    ),
  sorting: taskSortingSchema.default("modificationDate"),
  limit: z
    .int()
    .positive()
    .optional()
    .describe("Maximum number of tasks returned, keeping the first ones of the sorting"),
});

export function listTasks(database: Database, input: z.input<typeof listTasksInput>) {
  const {
    archived,
    projectId,
    tagId,
    updatedSince,
    anyOfStatuses = [],
    anyOfProjectIds = [],
    anyOfTagIds = [],
    pullRequestNumber,
    query,
    sorting,
    limit,
  } = listTasksInput.parse(input);

  return database.transaction((transaction) => {
    const conditions: (SQL | undefined)[] = [];
    if (archived === true) {
      conditions.push(isTaskArchived);
    }
    if (archived === false) {
      conditions.push(isTaskActive);
    }
    if (projectId !== undefined) {
      requireProject(transaction, projectId);
      conditions.push(eq(tasks.projectId, projectId));
    }
    if (tagId !== undefined) {
      requireTag(transaction, tagId);
      conditions.push(carriesOneOfTags(transaction, [tagId]));
    }
    if (updatedSince !== undefined) {
      conditions.push(gte(tasks.updatedAt, new Date(updatedSince)));
    }
    if (anyOfStatuses.length > 0) {
      conditions.push(inArray(tasks.status, anyOfStatuses));
    }
    if (anyOfProjectIds.length > 0) {
      const projectIds = anyOfProjectIds.filter((projectId) => projectId !== null);
      conditions.push(
        or(
          projectIds.length > 0 ? inArray(tasks.projectId, projectIds) : undefined,
          anyOfProjectIds.includes(null) ? isNull(tasks.projectId) : undefined,
        ),
      );
    }
    if (anyOfTagIds.length > 0) {
      const tagIds = anyOfTagIds.filter((tagId) => tagId !== null);
      conditions.push(
        or(
          tagIds.length > 0 ? carriesOneOfTags(transaction, tagIds) : undefined,
          anyOfTagIds.includes(null) ? carriesNoTag(transaction) : undefined,
        ),
      );
    }
    if (pullRequestNumber !== undefined) {
      conditions.push(hasPullRequestLink(transaction, pullRequestNumber));
    }
    if (query !== undefined) {
      conditions.push(matchesEveryWord(transaction, query));
    }

    return selectTaskSummaries(transaction, and(...conditions), { sorting, limit });
  });
}
