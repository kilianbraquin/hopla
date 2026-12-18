import { asc, desc, eq, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import type { Transaction } from "../database/client.ts";
import { links, projects, subtasks, tasks, type TaskStatus } from "../database/schema.ts";
import { inJsonArray } from "./conditions.ts";
import type { taskSortingSchema } from "./schemas.ts";
import { selectTagsByTaskId } from "./tags.ts";

type TaskSorting = z.infer<typeof taskSortingSchema>;

const STATUS_SORTING_RANKS: Record<TaskStatus, number> = {
  IN_PROGRESS: 0,
  WAITING: 1,
  TODO: 2,
  DONE: 3,
  CANCELED: 4,
};

const statusSortingRank = sql`case ${tasks.status} ${sql.join(
  Object.entries(STATUS_SORTING_RANKS).map(([status, rank]) => sql`when ${status} then ${rank}`),
  sql` `,
)} end`;

type SubtaskCounts = { subtaskCount: number; checkedSubtaskCount: number };

const WITHOUT_SUBTASK: SubtaskCounts = { subtaskCount: 0, checkedSubtaskCount: 0 };

function selectSubtaskCountsByTaskId(
  transaction: Transaction,
  taskIds: number[],
): Map<number, SubtaskCounts> {
  const subtaskCounts = transaction
    .select({
      taskId: subtasks.taskId,
      subtaskCount: sql<number>`count(*)`,
      checkedSubtaskCount: sql<number>`sum(${subtasks.checked})`,
    })
    .from(subtasks)
    .where(inJsonArray(subtasks.taskId, taskIds))
    .groupBy(subtasks.taskId)
    .all();

  return new Map(subtaskCounts.map(({ taskId, ...counts }) => [taskId, counts]));
}

export function selectTaskSummaries(
  transaction: Transaction,
  condition: SQL | undefined,
  { sorting = "modificationDate", limit }: { sorting?: TaskSorting; limit?: number } = {},
) {
  const mostRecentlyModifiedFirst = [desc(tasks.updatedAt), desc(tasks.id)];
  const sortingOrders: Record<TaskSorting, SQL[]> = {
    status: [asc(statusSortingRank), ...mostRecentlyModifiedFirst],
    modificationDate: mostRecentlyModifiedFirst,
    creationDate: [desc(tasks.createdAt), ...mostRecentlyModifiedFirst],
    archivingDate: [desc(tasks.archivedAt), ...mostRecentlyModifiedFirst],
    title: [asc(sql`sort_key(${tasks.title})`), ...mostRecentlyModifiedFirst],
  };

  const orderedTasks = transaction
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      projectId: tasks.projectId,
      projectName: projects.name,
      projectColor: projects.color,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
      archivedAt: tasks.archivedAt,
    })
    .from(tasks)
    .leftJoin(projects, eq(projects.id, tasks.projectId))
    .where(condition)
    .orderBy(...sortingOrders[sorting]);
  const taskSummaries = (limit === undefined ? orderedTasks : orderedTasks.limit(limit)).all();

  const taskIds = taskSummaries.map((task) => task.id);

  const taskLinks = transaction
    .select({ taskId: links.taskId, url: links.url })
    .from(links)
    .where(inJsonArray(links.taskId, taskIds))
    .orderBy(asc(links.id))
    .all();
  const linksByTaskId = Map.groupBy(taskLinks, (link) => link.taskId);
  const tagsByTaskId = selectTagsByTaskId(transaction, taskIds);
  const subtaskCountsByTaskId = selectSubtaskCountsByTaskId(transaction, taskIds);

  return taskSummaries.map(({ projectId, projectName, projectColor, ...task }) => ({
    ...task,
    ...(subtaskCountsByTaskId.get(task.id) ?? WITHOUT_SUBTASK),
    links: (linksByTaskId.get(task.id) ?? []).map((link) => link.url),
    project:
      projectId === null || projectName === null || projectColor === null
        ? null
        : { id: projectId, name: projectName, color: projectColor },
    tags: tagsByTaskId.get(task.id) ?? [],
  }));
}
