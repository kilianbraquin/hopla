import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { subtasks } from "../database/schema.ts";
import { SubtaskPositionOutOfRangeError } from "./errors.ts";
import { requireActor, requireSubtask, requireTask } from "./lookups.ts";
import { actorIdSchema, idSchema, positionSchema, subtaskTitleSchema } from "./schemas.ts";
import { recordTaskChange } from "./task-changes.ts";

const subtaskReferenceInput = z.strictObject({ actorId: actorIdSchema, subtaskId: idSchema });

function orderedSubtaskIds(transaction: Transaction, taskId: number): number[] {
  return transaction
    .select({ id: subtasks.id })
    .from(subtasks)
    .where(eq(subtasks.taskId, taskId))
    .orderBy(asc(subtasks.position))
    .all()
    .map((subtask) => subtask.id);
}

function writePositions(transaction: Transaction, subtaskIds: number[]): void {
  subtaskIds.forEach((subtaskId, position) => {
    transaction.update(subtasks).set({ position }).where(eq(subtasks.id, subtaskId)).run();
  });
}

export function insertSubtask(
  transaction: Transaction,
  actorId: string,
  taskId: number,
  title: string,
  position?: number,
): number {
  const subtaskIds = orderedSubtaskIds(transaction, taskId);
  const targetPosition = position ?? subtaskIds.length;
  if (targetPosition > subtaskIds.length) {
    throw new SubtaskPositionOutOfRangeError(targetPosition, subtaskIds.length);
  }

  const subtask = transaction
    .insert(subtasks)
    .values({ taskId, title, checked: false, position: targetPosition })
    .returning({ id: subtasks.id })
    .get();
  subtaskIds.splice(targetPosition, 0, subtask.id);
  writePositions(transaction, subtaskIds);

  recordTaskChange(transaction, taskId, actorId);
  return subtask.id;
}

function setSubtaskChecked(
  database: Database,
  input: z.input<typeof subtaskReferenceInput>,
  checked: boolean,
): void {
  const { actorId, subtaskId } = subtaskReferenceInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const subtask = requireSubtask(transaction, subtaskId);
    if (subtask.checked === checked) {
      return;
    }

    transaction.update(subtasks).set({ checked }).where(eq(subtasks.id, subtaskId)).run();
    recordTaskChange(transaction, subtask.taskId, actorId);
  });
}

export const addSubtaskInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  title: subtaskTitleSchema,
  position: positionSchema.optional(),
});

export function addSubtask(database: Database, input: z.input<typeof addSubtaskInput>): number {
  const { actorId, taskId, title, position } = addSubtaskInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    return insertSubtask(transaction, actorId, taskId, title, position);
  });
}

export const addSubtasksInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  titles: z.array(subtaskTitleSchema).min(1).describe("The subtasks, in the order they are added"),
  position: positionSchema
    .optional()
    .describe(
      "Index where the first added subtask is inserted, starting at 0: the subtask currently at that index and the ones after it move down, after the added subtasks. Omit it to add at the end.",
    ),
});

export function addSubtasks(database: Database, input: z.input<typeof addSubtasksInput>) {
  const { actorId, taskId, titles, position } = addSubtasksInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    return titles.map((title, index) => {
      const subtaskPosition = position === undefined ? undefined : position + index;
      return { id: insertSubtask(transaction, actorId, taskId, title, subtaskPosition), title };
    });
  });
}

export const renameSubtaskInput = z.strictObject({
  actorId: actorIdSchema,
  subtaskId: idSchema,
  title: subtaskTitleSchema,
});

export function renameSubtask(database: Database, input: z.input<typeof renameSubtaskInput>): void {
  const { actorId, subtaskId, title } = renameSubtaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const subtask = requireSubtask(transaction, subtaskId);
    if (subtask.title === title) {
      return;
    }

    transaction.update(subtasks).set({ title }).where(eq(subtasks.id, subtaskId)).run();
    recordTaskChange(transaction, subtask.taskId, actorId);
  });
}

export const checkSubtaskInput = subtaskReferenceInput;

export function checkSubtask(database: Database, input: z.input<typeof checkSubtaskInput>): void {
  setSubtaskChecked(database, input, true);
}

export const uncheckSubtaskInput = subtaskReferenceInput;

export function uncheckSubtask(
  database: Database,
  input: z.input<typeof uncheckSubtaskInput>,
): void {
  setSubtaskChecked(database, input, false);
}

export const moveSubtaskInput = z.strictObject({
  actorId: actorIdSchema,
  subtaskId: idSchema,
  position: positionSchema,
});

export function moveSubtask(database: Database, input: z.input<typeof moveSubtaskInput>): void {
  const { actorId, subtaskId, position } = moveSubtaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const subtask = requireSubtask(transaction, subtaskId);
    const subtaskIds = orderedSubtaskIds(transaction, subtask.taskId);
    const lastPosition = subtaskIds.length - 1;
    if (position > lastPosition) {
      throw new SubtaskPositionOutOfRangeError(position, lastPosition);
    }
    if (position === subtask.position) {
      return;
    }

    subtaskIds.splice(subtask.position, 1);
    subtaskIds.splice(position, 0, subtaskId);
    writePositions(transaction, subtaskIds);

    recordTaskChange(transaction, subtask.taskId, actorId);
  });
}

export const removeSubtaskInput = subtaskReferenceInput;

export function removeSubtask(database: Database, input: z.input<typeof removeSubtaskInput>): void {
  const { actorId, subtaskId } = removeSubtaskInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const subtask = requireSubtask(transaction, subtaskId);

    transaction.delete(subtasks).where(eq(subtasks.id, subtaskId)).run();
    writePositions(transaction, orderedSubtaskIds(transaction, subtask.taskId));

    recordTaskChange(transaction, subtask.taskId, actorId);
  });
}
