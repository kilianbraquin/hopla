import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { tags, tasks, taskTags } from "../database/schema.ts";
import { inJsonArray, isTaskActive } from "./conditions.ts";
import { TagAlreadyExistsError, TagPositionOutOfRangeError } from "./errors.ts";
import { requireActor, requireTag, requireTask } from "./lookups.ts";
import { actorIdSchema, idSchema, tagNameSchema, tagPositionSchema } from "./schemas.ts";
import { recordTaskChange } from "./task-changes.ts";

function isTagAssigned(transaction: Transaction, taskId: number, tagId: number): boolean {
  const assignment = transaction
    .select()
    .from(taskTags)
    .where(and(eq(taskTags.taskId, taskId), eq(taskTags.tagId, tagId)))
    .get();
  return assignment !== undefined;
}

export function attachTag(
  transaction: Transaction,
  actorId: string,
  taskId: number,
  tagId: number,
): void {
  requireTag(transaction, tagId);
  if (isTagAssigned(transaction, taskId, tagId)) {
    return;
  }

  transaction.insert(taskTags).values({ taskId, tagId }).run();
  recordTaskChange(transaction, taskId, actorId);
}

type TaskTag = { id: number; name: string };

export function selectTagsByTaskId(
  transaction: Transaction,
  taskIds: number[],
): Map<number, TaskTag[]> {
  const assignedTags = transaction
    .select({ taskId: taskTags.taskId, id: tags.id, name: tags.name })
    .from(taskTags)
    .innerJoin(tags, eq(tags.id, taskTags.tagId))
    .where(inJsonArray(taskTags.taskId, taskIds))
    .orderBy(asc(tags.position))
    .all();

  const tagsByTaskId = new Map<number, TaskTag[]>(taskIds.map((taskId) => [taskId, []]));
  for (const { taskId, ...tag } of assignedTags) {
    tagsByTaskId.get(taskId)?.push(tag);
  }
  return tagsByTaskId;
}

function orderedTagIds(transaction: Transaction): number[] {
  return transaction
    .select({ id: tags.id })
    .from(tags)
    .orderBy(asc(tags.position))
    .all()
    .map((tag) => tag.id);
}

function writePositions(transaction: Transaction, tagIds: number[]): void {
  tagIds.forEach((tagId, position) => {
    transaction.update(tags).set({ position }).where(eq(tags.id, tagId)).run();
  });
}

function refuseTakenTagName(transaction: Transaction, name: string): void {
  const namesake = transaction.select().from(tags).where(eq(tags.name, name)).get();
  if (namesake !== undefined) {
    throw new TagAlreadyExistsError(namesake.id, name);
  }
}

export const createTagInput = z.strictObject({ actorId: actorIdSchema, name: tagNameSchema });

export function createTag(database: Database, input: z.input<typeof createTagInput>): number {
  const { actorId, name } = createTagInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    refuseTakenTagName(transaction, name);
    const tag = transaction
      .insert(tags)
      .values({ name, position: orderedTagIds(transaction).length })
      .returning({ id: tags.id })
      .get();
    return tag.id;
  });
}

export const renameTagInput = z.strictObject({
  actorId: actorIdSchema,
  tagId: idSchema,
  name: tagNameSchema,
});

export function renameTag(database: Database, input: z.input<typeof renameTagInput>): void {
  const { actorId, tagId, name } = renameTagInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const tag = requireTag(transaction, tagId);
    if (tag.name === name) {
      return;
    }

    refuseTakenTagName(transaction, name);
    transaction.update(tags).set({ name }).where(eq(tags.id, tagId)).run();
  });
}

export const moveTagInput = z.strictObject({
  actorId: actorIdSchema,
  tagId: idSchema,
  position: tagPositionSchema,
});

export function moveTag(database: Database, input: z.input<typeof moveTagInput>): void {
  const { actorId, tagId, position } = moveTagInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const tag = requireTag(transaction, tagId);
    const tagIds = orderedTagIds(transaction);
    const lastPosition = tagIds.length - 1;
    if (position > lastPosition) {
      throw new TagPositionOutOfRangeError(position, lastPosition);
    }
    if (position === tag.position) {
      return;
    }

    tagIds.splice(tag.position, 1);
    tagIds.splice(position, 0, tagId);
    writePositions(transaction, tagIds);
  });
}

export const deleteTagInput = z.strictObject({ actorId: actorIdSchema, tagId: idSchema });

export function deleteTag(database: Database, input: z.input<typeof deleteTagInput>): void {
  const { actorId, tagId } = deleteTagInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTag(transaction, tagId);
    transaction.delete(tags).where(eq(tags.id, tagId)).run();
    writePositions(transaction, orderedTagIds(transaction));
  });
}

export function listTags(database: Database) {
  return database
    .select({ id: tags.id, name: tags.name })
    .from(tags)
    .orderBy(asc(tags.position))
    .all();
}

// The client alone shows how many active tasks carry a tag: the tool of the MCP server lists the
// tags with listTags, without it.
export function listTagsWithActiveTaskCount(database: Database) {
  const activeTaskCounts = database
    .select({ tagId: taskTags.tagId, activeTaskCount: sql<number>`count(*)` })
    .from(taskTags)
    .innerJoin(tasks, eq(tasks.id, taskTags.taskId))
    .where(isTaskActive)
    .groupBy(taskTags.tagId)
    .all();
  const activeTaskCountByTagId = new Map(
    activeTaskCounts.map(({ tagId, activeTaskCount }) => [tagId, activeTaskCount]),
  );

  return listTags(database).map((tag) => ({
    ...tag,
    activeTaskCount: activeTaskCountByTagId.get(tag.id) ?? 0,
  }));
}

const tagAssignmentInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  tagId: idSchema,
});

export const assignTagInput = tagAssignmentInput;

export function assignTag(database: Database, input: z.input<typeof assignTagInput>): void {
  const { actorId, taskId, tagId } = assignTagInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    attachTag(transaction, actorId, taskId, tagId);
  });
}

export const unassignTagInput = tagAssignmentInput;

export function unassignTag(database: Database, input: z.input<typeof unassignTagInput>): void {
  const { actorId, taskId, tagId } = unassignTagInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    requireTag(transaction, tagId);
    if (!isTagAssigned(transaction, taskId, tagId)) {
      return;
    }

    transaction
      .delete(taskTags)
      .where(and(eq(taskTags.taskId, taskId), eq(taskTags.tagId, tagId)))
      .run();
    recordTaskChange(transaction, taskId, actorId);
  });
}
