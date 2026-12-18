import { eq } from "drizzle-orm";
import type { Transaction } from "../database/client.ts";
import { actors, projects, subtasks, tags, tasks } from "../database/schema.ts";
import {
  ActorNotFoundError,
  ProjectNotFoundError,
  SubtaskNotFoundError,
  TagNotFoundError,
  TaskNotFoundError,
} from "./errors.ts";

export function requireActor(transaction: Transaction, actorId: string) {
  const actor = transaction.select().from(actors).where(eq(actors.id, actorId)).get();
  if (actor === undefined) {
    throw new ActorNotFoundError(actorId);
  }
  return actor;
}

export function requireTask(transaction: Transaction, taskId: number) {
  const task = transaction.select().from(tasks).where(eq(tasks.id, taskId)).get();
  if (task === undefined) {
    throw new TaskNotFoundError(taskId);
  }
  return task;
}

export function requireSubtask(transaction: Transaction, subtaskId: number) {
  const subtask = transaction.select().from(subtasks).where(eq(subtasks.id, subtaskId)).get();
  if (subtask === undefined) {
    throw new SubtaskNotFoundError(subtaskId);
  }
  return subtask;
}

export function requireProject(transaction: Transaction, projectId: number) {
  const project = transaction.select().from(projects).where(eq(projects.id, projectId)).get();
  if (project === undefined) {
    throw new ProjectNotFoundError(projectId);
  }
  return project;
}

export function requireTag(transaction: Transaction, tagId: number) {
  const tag = transaction.select().from(tags).where(eq(tags.id, tagId)).get();
  if (tag === undefined) {
    throw new TagNotFoundError(tagId);
  }
  return tag;
}
