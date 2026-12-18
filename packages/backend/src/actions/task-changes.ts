import { eq } from "drizzle-orm";
import type { Transaction } from "../database/client.ts";
import { tasks } from "../database/schema.ts";
import { registerTaskActorWithChange } from "./task-actors.ts";

export function recordTaskChange(transaction: Transaction, taskId: number, actorId: string): void {
  const changedAt = new Date();
  transaction.update(tasks).set({ updatedAt: changedAt }).where(eq(tasks.id, taskId)).run();
  registerTaskActorWithChange(transaction, taskId, actorId, changedAt);
}
