import { asc, count, eq, or } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { PROJECT_COLORS, type ProjectColor, projects, tasks } from "../database/schema.ts";
import { isTaskActive } from "./conditions.ts";
import { ProjectPositionOutOfRangeError, SubtaskProjectError } from "./errors.ts";
import { requireActor, requireProject, requireTask } from "./lookups.ts";
import {
  actorIdSchema,
  idSchema,
  projectColorSchema,
  projectDescriptionSchema,
  projectNameSchema,
  projectPositionSchema,
} from "./schemas.ts";
import { removeProjectWorkingDirectories } from "./settings.ts";
import { recordTaskChange } from "./task-changes.ts";

type TaskProject = { id: number; projectId: number | null; parentTaskId: number | null };

function changeTaskProject(
  transaction: Transaction,
  actorId: string,
  task: TaskProject,
  projectId: number | null,
): void {
  if (task.projectId === projectId) {
    return;
  }
  if (task.parentTaskId !== null) {
    throw new SubtaskProjectError(task.id, task.parentTaskId);
  }

  const movedTasks = transaction
    .update(tasks)
    .set({ projectId })
    .where(or(eq(tasks.id, task.id), eq(tasks.parentTaskId, task.id)))
    .returning({ id: tasks.id })
    .all();
  const changedAt = new Date();
  for (const movedTask of movedTasks) {
    recordTaskChange(transaction, movedTask.id, actorId, changedAt);
  }
}

export function attachProject(
  transaction: Transaction,
  actorId: string,
  task: TaskProject,
  projectId: number,
): void {
  requireProject(transaction, projectId);
  changeTaskProject(transaction, actorId, task, projectId);
}

function orderedProjectIds(transaction: Transaction): number[] {
  return transaction
    .select({ id: projects.id })
    .from(projects)
    .orderBy(asc(projects.position))
    .all()
    .map((project) => project.id);
}

function writePositions(transaction: Transaction, projectIds: number[]): void {
  projectIds.forEach((projectId, position) => {
    transaction.update(projects).set({ position }).where(eq(projects.id, projectId)).run();
  });
}

// The first color of the palette wins a tie, so that the first projects take its colors in order.
function findLeastUsedColor(transaction: Transaction): ProjectColor {
  const coloredProjects = transaction.select({ color: projects.color }).from(projects).all();
  const projectCountByColor = Map.groupBy(coloredProjects, (project) => project.color);
  const countProjects = (color: ProjectColor) => projectCountByColor.get(color)?.length ?? 0;

  return PROJECT_COLORS.reduce((leastUsedColor, color) =>
    countProjects(color) < countProjects(leastUsedColor) ? color : leastUsedColor,
  );
}

export const createProjectInput = z.strictObject({
  actorId: actorIdSchema,
  name: projectNameSchema,
  description: projectDescriptionSchema.optional(),
  color: projectColorSchema.optional(),
});

export function createProject(
  database: Database,
  input: z.input<typeof createProjectInput>,
): number {
  const { actorId, name, description, color } = createProjectInput.parse(input);

  return database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const project = transaction
      .insert(projects)
      .values({
        name,
        description,
        color: color ?? findLeastUsedColor(transaction),
        position: orderedProjectIds(transaction).length,
      })
      .returning({ id: projects.id })
      .get();
    return project.id;
  });
}

export const updateProjectInput = z.strictObject({
  actorId: actorIdSchema,
  projectId: idSchema,
  name: projectNameSchema.optional(),
  description: projectDescriptionSchema.nullable().optional(),
  color: projectColorSchema.optional(),
});

export function updateProject(database: Database, input: z.input<typeof updateProjectInput>): void {
  const { actorId, projectId, name, description, color } = updateProjectInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireProject(transaction, projectId);
    if (name !== undefined) {
      transaction.update(projects).set({ name }).where(eq(projects.id, projectId)).run();
    }
    if (description !== undefined) {
      transaction.update(projects).set({ description }).where(eq(projects.id, projectId)).run();
    }
    if (color !== undefined) {
      transaction.update(projects).set({ color }).where(eq(projects.id, projectId)).run();
    }
  });
}

export const moveProjectInput = z.strictObject({
  actorId: actorIdSchema,
  projectId: idSchema,
  position: projectPositionSchema,
});

export function moveProject(database: Database, input: z.input<typeof moveProjectInput>): void {
  const { actorId, projectId, position } = moveProjectInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const project = requireProject(transaction, projectId);
    const projectIds = orderedProjectIds(transaction);
    const lastPosition = projectIds.length - 1;
    if (position > lastPosition) {
      throw new ProjectPositionOutOfRangeError(position, lastPosition);
    }
    if (position === project.position) {
      return;
    }

    projectIds.splice(project.position, 1);
    projectIds.splice(position, 0, projectId);
    writePositions(transaction, projectIds);
  });
}

export const deleteProjectInput = z.strictObject({ actorId: actorIdSchema, projectId: idSchema });

export function deleteProject(database: Database, input: z.input<typeof deleteProjectInput>): void {
  const { actorId, projectId } = deleteProjectInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireProject(transaction, projectId);
    transaction.delete(tasks).where(eq(tasks.projectId, projectId)).run();
    transaction.delete(projects).where(eq(projects.id, projectId)).run();
    writePositions(transaction, orderedProjectIds(transaction));
    removeProjectWorkingDirectories(transaction, projectId);
  });
}

export function listProjects(database: Database) {
  return database
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      color: projects.color,
    })
    .from(projects)
    .orderBy(asc(projects.position))
    .all();
}

// The client alone shows how many active tasks a project holds: the tool of the MCP server gives
// the active parent tasks of a project instead.
export function listProjectsWithActiveTaskCount(database: Database) {
  const activeTaskCounts = database
    .select({ projectId: tasks.projectId, activeTaskCount: count() })
    .from(tasks)
    .where(isTaskActive)
    .groupBy(tasks.projectId)
    .all();
  const activeTaskCountByProjectId = new Map(
    activeTaskCounts.map(({ projectId, activeTaskCount }) => [projectId, activeTaskCount]),
  );

  return listProjects(database).map((project) => ({
    ...project,
    activeTaskCount: activeTaskCountByProjectId.get(project.id) ?? 0,
  }));
}

export const assignProjectInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
  projectId: idSchema,
});

export function assignProject(database: Database, input: z.input<typeof assignProjectInput>): void {
  const { actorId, taskId, projectId } = assignProjectInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    attachProject(transaction, actorId, task, projectId);
  });
}

export const unassignProjectInput = z.strictObject({
  actorId: actorIdSchema,
  taskId: idSchema,
});

export function unassignProject(
  database: Database,
  input: z.input<typeof unassignProjectInput>,
): void {
  const { actorId, taskId } = unassignProjectInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    const task = requireTask(transaction, taskId);
    changeTaskProject(transaction, actorId, task, null);
  });
}
