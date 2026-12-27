import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import {
  ParentTaskIsSubtaskError,
  TaskHasSubtasksError,
  TaskIsItsOwnParentError,
} from "./errors.ts";
import { requireActor, requireTask } from "./lookups.ts";
import { actorIdSchema, idSchema } from "./schemas.ts";
import { recordTaskChange } from "./task-changes.ts";

function hasSubtasks(transaction: Transaction, taskId: number): boolean {
  const subtask = transaction
    .select({ id: tasks.id })
    .from(tasks)
    .where(eq(tasks.parentTaskId, taskId))
    .limit(1)
    .get();
  return subtask !== undefined;
}

export function attachParentTask(
  transaction: Transaction,
  actorId: string,
  task: { id: number; parentTaskId: number | null },
  parentTaskId: number,
): void {
  const parentTask = requireTask(transaction, parentTaskId);
  if (task.parentTaskId === parentTaskId) {
    return;
  }
  if (task.id === parentTaskId) {
    throw new TaskIsItsOwnParentError(task.id);
  }
  if (parentTask.parentTaskId !== null) {
    throw new ParentTaskIsSubtaskError(parentTaskId, parentTask.parentTaskId);
  }
  if (hasSubtasks(transaction, task.id)) {
    throw new TaskHasSubtasksError(task.id);
  }

  transaction
    .update(tasks)
    .set({ parentTaskId, projectId: parentTask.projectId })
    .where(eq(tasks.id, task.id))
    .run();
  recordTaskChange(transaction, task.id, actorId);
}

export const assignParentTaskInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  parentTaskId: idSchema,
});

export function assignParentTask(
  database: Database,
  input: z.input<typeof assignParentTaskInput>,
): void {
  const { actorId, taskId, parentTaskId } = assignParentTaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    attachParentTask(transaction, actorId, task, parentTaskId);
  });
}

export const unassignParentTaskInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
});

export function unassignParentTask(
  database: Database,
  input: z.input<typeof unassignParentTaskInput>,
): void {
  const { actorId, taskId } = unassignParentTaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    if (task.parentTaskId === null) {
      return;
    }

    transaction.update(tasks).set({ parentTaskId: null }).where(eq(tasks.id, taskId)).run();
    recordTaskChange(transaction, taskId, actorId);
  });
}
