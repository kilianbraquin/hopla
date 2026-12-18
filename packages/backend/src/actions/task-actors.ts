import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { taskActors } from "../database/schema.ts";
import { requireActor, requireTask } from "./lookups.ts";
import { actorIdSchema, idSchema } from "./schemas.ts";

const TASK_AND_ACTOR = [taskActors.taskId, taskActors.actorId];

export function registerTaskActorWithChange(
  transaction: Transaction,
  taskId: number,
  actorId: string,
  changedAt: Date,
): void {
  transaction
    .insert(taskActors)
    .values({ taskId, actorId, hasChangedTask: true, lastActivityAt: changedAt })
    .onConflictDoUpdate({
      target: TASK_AND_ACTOR,
      set: { hasChangedTask: true, lastActivityAt: changedAt },
    })
    .run();
}

export const registerTaskActorInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
});

export function registerTaskActor(
  database: Database,
  input: z.input<typeof registerTaskActorInput>,
): void {
  const { actorId, taskId } = registerTaskActorInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    const registeredAt = new Date();
    transaction
      .insert(taskActors)
      .values({ taskId, actorId, hasChangedTask: false, lastActivityAt: registeredAt })
      .onConflictDoUpdate({ target: TASK_AND_ACTOR, set: { lastActivityAt: registeredAt } })
      .run();
  });
}
