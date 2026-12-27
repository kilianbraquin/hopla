import { eq } from "drizzle-orm";
import type { Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import { registerTaskActorWithChange } from "./task-actors.ts";

export function moveTaskModificationDate(
  transaction: Transaction,
  taskId: number,
  modifiedAt: Date,
): void {
  transaction.update(tasks).set({ updatedAt: modifiedAt }).where(eq(tasks.id, taskId)).run();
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
