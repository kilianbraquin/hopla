import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { FINAL_TASK_STATUSES, tasks, type TaskStatus } from "../database/schema.ts";
import { insertLink } from "./links.ts";
import { requireActor, requireTask } from "./lookups.ts";
import { attachProject } from "./projects.ts";
import {
  actorIdSchema,
  idSchema,
  linkUrlSchema,
  statusSchema,
  subtaskTitleSchema,
  taskDescriptionSchema,
  taskTitleSchema,
} from "./schemas.ts";
import { insertSubtask } from "./subtasks.ts";
import { attachTag } from "./tags.ts";
import { registerTaskActorWithChange } from "./task-actors.ts";

const TASK_FIELDS = ["title", "description", "status"] as const;

function isFinalStatus(status: TaskStatus): boolean {
  return FINAL_TASK_STATUSES.some((finalStatus) => finalStatus === status);
}

export const createTaskInput = z.strictObject({
  actorId: actorIdSchema,
  title: taskTitleSchema,
  description: taskDescriptionSchema.optional(),
  status: statusSchema.default("TODO"),
  subtasks: z.array(subtaskTitleSchema).default([]),
  links: z.array(linkUrlSchema).default([]),
  projectId: idSchema.optional(),
  tagIds: z.array(idSchema).default([]),
});

export function createTask(database: Database, input: z.input<typeof createTaskInput>): number {
  const { actorId, subtasks, links, projectId, tagIds, ...fields } = createTaskInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const createdAt = new Date();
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

    for (const title of subtasks) {
      insertSubtask(transaction, actorId, task.id, title);
    }
    for (const url of links) {
      insertLink(transaction, actorId, task.id, url);
    }
    if (projectId !== undefined) {
      attachProject(transaction, actorId, { id: task.id, projectId: null }, projectId);
    }
    for (const tagId of tagIds) {
      attachTag(transaction, actorId, task.id, tagId);
    }
    return task.id;
  });
}

export const updateTaskInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  title: taskTitleSchema.optional(),
  description: taskDescriptionSchema.nullable().optional(),
  status: statusSchema.optional(),
});

export function updateTask(database: Database, input: z.input<typeof updateTaskInput>): void {
  const { actorId, taskId, ...changes } = updateTaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    const hasChangedField = TASK_FIELDS.some(
      (field) => changes[field] !== undefined && changes[field] !== task[field],
    );
    if (!hasChangedField) {
      return;
    }

    const changedAt = new Date();
    const newStatus = changes.status ?? task.status;
    const archivedAtOfNewStatus = isFinalStatus(newStatus) ? changedAt : null;
    const archivedAt = newStatus === task.status ? task.archivedAt : archivedAtOfNewStatus;
    transaction
      .update(tasks)
      .set({ ...changes, updatedAt: changedAt, archivedAt })
      .where(eq(tasks.id, taskId))
      .run();
    registerTaskActorWithChange(transaction, taskId, actorId, changedAt);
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
