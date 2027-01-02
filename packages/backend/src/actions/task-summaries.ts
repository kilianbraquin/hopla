import { asc, count, desc, eq, ne, sql, type SQL, type SQLWrapper } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { z } from "zod";
import type { Transaction } from "../database/client.ts";
import { isFinalStatus, links, projects, tasks, type TaskStatus } from "../database/schema.ts";
import { toLocalIsoDay } from "../local-iso-day.ts";
import { inJsonArray } from "./conditions.ts";
import { selectFollowedLinksByTaskId, type FollowedLinkSummary } from "./followed-links.ts";
import type { taskSortingSchema, WaitingFor } from "./schemas.ts";
import { selectTagsByTaskId } from "./tags.ts";

export type TaskSorting = z.infer<typeof taskSortingSchema>;

const STATUS_SORTING_RANKS: Record<TaskStatus, number> = {
  IN_PROGRESS: 0,
  WAITING: 1,
  NEXT: 2,
  BACKLOG: 3,
  DONE: 4,
  CANCELED: 5,
};

const statusSortingRank = sql`case ${tasks.status} ${sql.join(
  Object.entries(STATUS_SORTING_RANKS).map(([status, rank]) => sql`when ${status} then ${rank}`),
  sql` `,
)} end`;

export const parentTasks = alias(tasks, "parent_tasks");

function selectSubtaskProgressByParentTaskId(transaction: Transaction, parentTaskIds: number[]) {
  const progresses = transaction
    .select({
      parentTaskId: tasks.parentTaskId,
      done: count(sql`case when ${eq(tasks.status, "DONE")} then 1 end`),
      total: count(sql`case when ${ne(tasks.status, "CANCELED")} then 1 end`),
    })
    .from(tasks)
    .where(inJsonArray(tasks.parentTaskId, parentTaskIds))
    .groupBy(tasks.parentTaskId)
    .all();
  return new Map(
    progresses.map(({ parentTaskId, ...subtaskProgress }) => [parentTaskId, subtaskProgress]),
  );
}

function hasDayStarted(isoDay: string): boolean {
  return isoDay <= toLocalIsoDay(new Date());
}

type AwaitedTask = Pick<typeof tasks.$inferSelect, "id" | "title" | "status">;

function selectAwaitedTasksById(
  transaction: Transaction,
  waitingTasks: { waitingFor: WaitingFor | null }[],
): Map<number, AwaitedTask> {
  const awaitedTaskIds = waitingTasks.flatMap(({ waitingFor }) =>
    waitingFor?.kind === "tasks" ? waitingFor.taskIds : [],
  );
  const awaitedTasks = transaction
    .select({ id: tasks.id, title: tasks.title, status: tasks.status })
    .from(tasks)
    .where(inJsonArray(tasks.id, awaitedTaskIds))
    .all();
  return new Map(awaitedTasks.map((task) => [task.id, task]));
}

function toWaitingForSummary(
  waitingFor: WaitingFor,
  awaitedTasksById: Map<number, AwaitedTask>,
  followedLinks: FollowedLinkSummary[],
) {
  if (waitingFor.kind === "date") {
    return { ...waitingFor, isFulfilled: hasDayStarted(waitingFor.date) };
  }
  if (waitingFor.kind === "linkActivity") {
    return { kind: waitingFor.kind, links: followedLinks };
  }
  // A deleted task keeps its id among the awaited ones, and holds the task no longer.
  const awaitedTasks = waitingFor.taskIds.flatMap((id) => awaitedTasksById.get(id) ?? []);
  return {
    kind: waitingFor.kind,
    tasks: awaitedTasks,
    isFulfilled: awaitedTasks.every(({ status }) => isFinalStatus(status)),
  };
}

export function selectTaskSummaries(
  transaction: Transaction,
  condition: SQL | undefined,
  {
    sorting = "modificationDate",
    modificationDate = tasks.updatedAt,
    limit,
  }: { sorting?: TaskSorting; modificationDate?: SQLWrapper; limit?: number } = {},
) {
  const mostRecentlyModifiedFirst = [desc(modificationDate), desc(tasks.id)];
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
      waitingFor: tasks.waitingFor,
      projectId: tasks.projectId,
      projectName: projects.name,
      projectColor: projects.color,
      parentTaskId: parentTasks.id,
      parentTaskTitle: parentTasks.title,
      parentTaskStatus: parentTasks.status,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
      archivedAt: tasks.archivedAt,
    })
    .from(tasks)
    .leftJoin(projects, eq(projects.id, tasks.projectId))
    .leftJoin(parentTasks, eq(parentTasks.id, tasks.parentTaskId))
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
  const subtaskProgressByParentTaskId = selectSubtaskProgressByParentTaskId(transaction, taskIds);
  const awaitedTasksById = selectAwaitedTasksById(transaction, taskSummaries);
  const followedLinksByTaskId = selectFollowedLinksByTaskId(transaction, taskIds);

  return taskSummaries.map(
    ({
      waitingFor,
      projectId,
      projectName,
      projectColor,
      parentTaskId,
      parentTaskTitle,
      parentTaskStatus,
      ...task
    }) => ({
      ...task,
      waitingFor:
        waitingFor === null
          ? null
          : toWaitingForSummary(
              waitingFor,
              awaitedTasksById,
              followedLinksByTaskId.get(task.id) ?? [],
            ),
      links: (linksByTaskId.get(task.id) ?? []).map((link) => link.url),
      project:
        projectId === null || projectName === null || projectColor === null
          ? null
          : { id: projectId, name: projectName, color: projectColor },
      parentTask:
        parentTaskId === null || parentTaskTitle === null || parentTaskStatus === null
          ? null
          : { id: parentTaskId, title: parentTaskTitle, status: parentTaskStatus },
      subtaskProgress: subtaskProgressByParentTaskId.get(task.id) ?? null,
      tags: tagsByTaskId.get(task.id) ?? [],
    }),
  );
}
