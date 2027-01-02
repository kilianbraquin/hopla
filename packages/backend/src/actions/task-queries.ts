import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  like,
  max,
  notInArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import {
  ACTIVE_TASK_STATUSES,
  actors,
  FINAL_TASK_STATUSES,
  links,
  taskActors,
  tasks,
  taskTags,
  type TaskStatus,
} from "../database/schema.ts";
import { findGithubPullRequest } from "../links/addresses.ts";
import {
  containsText,
  containsUrlPart,
  inJsonArray,
  isTaskActive,
  isTaskArchived,
  matchesEveryWord,
} from "./conditions.ts";
import { TaskNotFoundError } from "./errors.ts";
import { isFollowableUrl } from "./followed-links.ts";
import { requireProject, requireTag, requireTask } from "./lookups.ts";
import { dateTimeSchema, idSchema, statusSchema, taskSortingSchema } from "./schemas.ts";
import { getSettings } from "./settings.ts";
import { parentTasks, selectTaskSummaries, type TaskSorting } from "./task-summaries.ts";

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

    const awaitedTaskIds =
      task.waitingFor?.kind === "tasks" ? task.waitingFor.tasks.map(({ id }) => id) : [];

    return {
      ...task,
      description,
      followableUrls: task.links.filter((url) => isFollowableUrl(transaction, url)),
      awaitedTaskSummaries: selectTaskSummaries(
        transaction,
        inJsonArray(tasks.id, awaitedTaskIds),
        { sorting: "status" },
      ),
      subtasks: selectTaskSummaries(transaction, eq(tasks.parentTaskId, taskId), {
        sorting: "status",
      }),
      actors: actorsOfTask,
    };
  });
}

export const listTaskDescriptionsInput = z.strictObject({ taskIds: z.array(idSchema) });

export function listTaskDescriptions(
  database: Database,
  input: z.input<typeof listTaskDescriptionsInput>,
) {
  const { taskIds } = listTaskDescriptionsInput.parse(input);

  return database
    .select({ taskId: tasks.id, description: tasks.description })
    .from(tasks)
    .where(inJsonArray(tasks.id, taskIds))
    .all();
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

function selectParentTaskIds(transaction: Transaction) {
  return transaction
    .select({ id: tasks.parentTaskId })
    .from(tasks)
    .where(isNotNull(tasks.parentTaskId));
}

const isUngroupedTask = or(
  isNull(parentTasks.id),
  inArray(parentTasks.status, [...FINAL_TASK_STATUSES]),
);

const isGroupedSubtask = inArray(parentTasks.status, [...ACTIVE_TASK_STATUSES]);

// The activity of a subtask brings its whole group forward, even when the subtask is not listed.
function latestModificationDateWithSubtasks(transaction: Transaction): SQL {
  const subtasks = alias(tasks, "subtasks");
  const latestSubtaskModificationDate = transaction
    .select({ updatedAt: max(subtasks.updatedAt) })
    .from(subtasks)
    .where(eq(subtasks.parentTaskId, tasks.id));
  return sql`max(${tasks.updatedAt}, coalesce(${latestSubtaskModificationDate}, ${tasks.updatedAt}))`;
}

function selectTasksGroupedByParentTask(
  transaction: Transaction,
  condition: SQL | undefined,
  sorting: TaskSorting,
) {
  const listedSubtaskStatuses = new Set<TaskStatus>(getSettings(transaction).listedSubtaskStatuses);
  const activeSubtasks = selectTaskSummaries(
    transaction,
    and(condition, isGroupedSubtask, isTaskActive),
    { sorting },
  );
  const activeSubtasksByParentTaskId = Map.groupBy(
    activeSubtasks,
    (subtask) => subtask.parentTask?.id,
  );
  const parentTaskIds = [...activeSubtasksByParentTaskId.keys()].filter((id) => id !== undefined);

  // The condition can leave out the parent task of a subtask it keeps, as the one of the statuses
  // does for a parent task of the backlog. It is listed even when the setting leaves that subtask
  // out: nothing else in the list would tell the work in progress of its group.
  const ungroupedTasks = selectTaskSummaries(
    transaction,
    and(isUngroupedTask, or(condition ?? sql`true`, inJsonArray(tasks.id, parentTaskIds))),
    { sorting, modificationDate: latestModificationDateWithSubtasks(transaction) },
  );
  return ungroupedTasks.flatMap((task) => [
    task,
    ...(activeSubtasksByParentTaskId.get(task.id) ?? []).filter((subtask) =>
      listedSubtaskStatuses.has(subtask.status),
    ),
  ]);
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

export const listTasksInput = z.strictObject({
  archived: z.boolean().optional(),
  projectId: idSchema.optional(),
  tagId: idSchema.optional(),
  updatedSince: dateTimeSchema.optional(),
  anyOfTaskIds: z
    .array(idSchema)
    .optional()
    .describe(
      "Ids of tasks: keeps these tasks, for example [22, 23], and fails when one of them does not exist",
    ),
  anyOfStatuses: z
    .array(statusSchema)
    .optional()
    .describe('Statuses: keeps the tasks that have one of them, for example ["BACKLOG", "NEXT"]'),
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
  hasSubtasks: z
    .boolean()
    .optional()
    .describe("true keeps the parent tasks, false the tasks without subtasks"),
  groupedByParentTask: z
    .boolean()
    .optional()
    .describe(
      "true lists the active subtasks of an active parent task right after it, but for the ones whose status the listedSubtaskStatuses setting leaves out. The parent task is listed once one of its active subtasks matches the filters, even when it does not match them itself, and is sorted by the latest modification of the task or of its subtasks",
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
    anyOfTaskIds = [],
    anyOfStatuses = [],
    anyOfProjectIds = [],
    anyOfTagIds = [],
    pullRequestNumber,
    query,
    hasSubtasks,
    groupedByParentTask = false,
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
    if (anyOfTaskIds.length > 0) {
      for (const taskId of anyOfTaskIds) {
        requireTask(transaction, taskId);
      }
      conditions.push(inJsonArray(tasks.id, anyOfTaskIds));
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
      conditions.push(matchesEveryWord(query, (word) => hasTitleOrLinkWithText(transaction, word)));
    }
    if (hasSubtasks !== undefined) {
      const parentTaskIds = selectParentTaskIds(transaction);
      conditions.push(
        hasSubtasks ? inArray(tasks.id, parentTaskIds) : notInArray(tasks.id, parentTaskIds),
      );
    }

    const condition = and(...conditions);
    if (groupedByParentTask) {
      return selectTasksGroupedByParentTask(transaction, condition, sorting).slice(0, limit);
    }
    return selectTaskSummaries(transaction, condition, { sorting, limit });
  });
}
