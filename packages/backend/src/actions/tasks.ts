import { isDeepStrictEqual } from "node:util";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { FINAL_TASK_STATUSES, tasks, type TaskStatus } from "../database/schema.ts";
import { TaskNotWaitingError } from "./errors.ts";
import { insertLink } from "./links.ts";
import { requireActor, requireTask } from "./lookups.ts";
import { attachParentTask } from "./parent-tasks.ts";
import { attachProject } from "./projects.ts";
import {
  actorIdSchema,
  idSchema,
  linkUrlSchema,
  statusSchema,
  taskDescriptionSchema,
  taskTitleSchema,
  type WaitingFor,
  waitingForSchema,
} from "./schemas.ts";
import { attachTag } from "./tags.ts";
import { registerTaskActorWithChange } from "./task-actors.ts";
import { recordTaskChange } from "./task-changes.ts";

const TASK_FIELDS = ["title", "description", "status", "waitingFor"] as const;

function isFinalStatus(status: TaskStatus): boolean {
  return FINAL_TASK_STATUSES.some((finalStatus) => finalStatus === status);
}

function refuseWaitingForInOtherStatus(
  status: TaskStatus,
  waitingFor: WaitingFor | null | undefined,
): void {
  if (status !== "WAITING" && waitingFor !== undefined && waitingFor !== null) {
    throw new TaskNotWaitingError(status);
  }
}

export function insertTask(
  transaction: Transaction,
  actorId: string,
  fields: Pick<typeof tasks.$inferInsert, (typeof TASK_FIELDS)[number]>,
  createdAt = new Date(),
): number {
  const task = transaction
    .insert(tasks)
    .values({
      ...fields,
      createdAt,
      updatedAt: createdAt,
      archivedAt: isFinalStatus(fields.status) ? createdAt : null,
    })
    .returning({ id: tasks.id })
    .get();
  registerTaskActorWithChange(transaction, task.id, actorId, createdAt);
  return task.id;
}

export const createTaskInput = z.strictObject({
  actorId: actorIdSchema,
  title: taskTitleSchema,
  description: taskDescriptionSchema.optional(),
  status: statusSchema.default("BACKLOG"),
  waitingFor: waitingForSchema.optional(),
  links: z.array(linkUrlSchema).default([]),
  projectId: idSchema.optional(),
  parentTaskId: idSchema.optional(),
  tagIds: z.array(idSchema).default([]),
});

export function createTask(database: Database, input: z.input<typeof createTaskInput>): number {
  const { actorId, links, projectId, parentTaskId, tagIds, ...fields } =
    createTaskInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    refuseWaitingForInOtherStatus(fields.status, fields.waitingFor);
    const taskId = insertTask(transaction, actorId, fields);

    for (const url of links) {
      insertLink(transaction, actorId, taskId, url);
    }
    if (projectId !== undefined) {
      attachProject(
        transaction,
        actorId,
        { id: taskId, projectId: null, parentTaskId: null },
        projectId,
      );
    }
    if (parentTaskId !== undefined) {
      attachParentTask(transaction, actorId, { id: taskId, parentTaskId: null }, parentTaskId);
    }
    for (const tagId of tagIds) {
      attachTag(transaction, actorId, taskId, tagId);
    }
    return taskId;
  });
}

export const updateTaskInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  title: taskTitleSchema.optional(),
  description: taskDescriptionSchema.nullable().optional(),
  status: statusSchema.optional(),
  waitingFor: waitingForSchema.nullable().optional(),
});

export function updateTask(database: Database, input: z.input<typeof updateTaskInput>): void {
  const { actorId, taskId, ...fields } = updateTaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    const newStatus = fields.status ?? task.status;
    refuseWaitingForInOtherStatus(newStatus, fields.waitingFor);
    const changes = newStatus === "WAITING" ? fields : { ...fields, waitingFor: null };
    const hasChangedField = TASK_FIELDS.some(
      (field) => changes[field] !== undefined && !isDeepStrictEqual(changes[field], task[field]),
    );
    if (!hasChangedField) {
      return;
    }

    const changedAt = new Date();
    const archivedAtOfNewStatus = isFinalStatus(newStatus) ? changedAt : null;
    const archivedAt = newStatus === task.status ? task.archivedAt : archivedAtOfNewStatus;
    transaction
      .update(tasks)
      .set({ ...changes, archivedAt })
      .where(eq(tasks.id, taskId))
      .run();
    recordTaskChange(transaction, taskId, actorId, changedAt);
  });
}

export const deleteTaskInput = z.strictObject({ actorId: actorIdSchema, taskId: idSchema });

export function deleteTask(database: Database, input: z.input<typeof deleteTaskInput>): void {
  const { actorId, taskId } = deleteTaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    transaction.delete(tasks).where(eq(tasks.id, taskId)).run();
  });
}
