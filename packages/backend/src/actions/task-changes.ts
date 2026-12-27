import { eq, inArray, or } from "drizzle-orm";
import type { Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import { registerTaskActorWithChange } from "./task-actors.ts";

export function moveTaskModificationDate(
  transaction: Transaction,
  taskId: number,
  modifiedAt: Date,
): void {
  const parentTaskId = transaction
    .select({ id: tasks.parentTaskId })
    .from(tasks)
    .where(eq(tasks.id, taskId));
  // The activity of a subtask counts as one of its parent task, which goes up the lists with it.
  transaction
    .update(tasks)
    .set({ updatedAt: modifiedAt })
    .where(or(eq(tasks.id, taskId), inArray(tasks.id, parentTaskId)))
    .run();
}

export function recordTaskChange(
  transaction: Transaction,
  taskId: number,
  actorId: string,
  changedAt = new Date(),
): void {
  moveTaskModificationDate(transaction, taskId, changedAt);
  registerTaskActorWithChange(transaction, taskId, actorId, changedAt);
}
