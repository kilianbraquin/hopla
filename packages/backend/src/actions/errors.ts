import type { TaskStatus } from "../database/schema.ts";

export class ActionError extends Error {}

export class ActorNotFoundError extends ActionError {
  constructor(actorId: string) {
    super(`Actor "${actorId}" does not exist: get an actorId from createActorId`);
    this.name = "ActorNotFoundError";
  }
}

export class TaskNotFoundError extends ActionError {
  constructor(taskId: number) {
    super(`Task ${taskId} does not exist`);
    this.name = "TaskNotFoundError";
  }
}

export class TaskNotWaitingError extends ActionError {
  constructor(status: TaskStatus) {
    super(
      `A task in ${status} waits for nothing: set its status to WAITING in the same call, or leave waitingFor out`,
    );
    this.name = "TaskNotWaitingError";
  }
}

export class TaskWaitsForItselfError extends ActionError {
  constructor(taskId: number, awaitedTaskId: number) {
    super(
      `Task ${taskId} cannot wait for task ${awaitedTaskId}: it would wait for itself, directly or through other tasks`,
    );
    this.name = "TaskWaitsForItselfError";
  }
}

export class TaskIsItsOwnParentError extends ActionError {
  constructor(taskId: number) {
    super(`Task ${taskId} cannot be its own parent task`);
    this.name = "TaskIsItsOwnParentError";
  }
}

export class ParentTaskIsSubtaskError extends ActionError {
  constructor(taskId: number, parentTaskId: number) {
    super(
      `Task ${taskId} cannot have subtasks, as it is a subtask of task ${parentTaskId}: take it out of its parent task first, or choose task ${parentTaskId} as the parent task`,
    );
    this.name = "ParentTaskIsSubtaskError";
  }
}

export class TaskHasSubtasksError extends ActionError {
  constructor(taskId: number) {
    super(
      `Task ${taskId} cannot have a parent task, as it has subtasks: take them out of it first`,
    );
    this.name = "TaskHasSubtasksError";
  }
}

export class SubtaskProjectError extends ActionError {
  constructor(taskId: number, parentTaskId: number) {
    super(
      `Task ${taskId} stays in the project of its parent task ${parentTaskId}: take it out of its parent task first, or change the project of task ${parentTaskId}, which moves all its subtasks`,
    );
    this.name = "SubtaskProjectError";
  }
}

export class LinkNotFoundError extends ActionError {
  constructor(taskId: number, url: string) {
    super(`Task ${taskId} has no link ${url}`);
    this.name = "LinkNotFoundError";
  }
}

export class LinkAlreadyExistsError extends ActionError {
  constructor(taskId: number, url: string) {
    super(`Task ${taskId} already has the link ${url}`);
    this.name = "LinkAlreadyExistsError";
  }
}

export class ProjectNotFoundError extends ActionError {
  constructor(projectId: number) {
    super(`Project ${projectId} does not exist`);
    this.name = "ProjectNotFoundError";
  }
}

export class ProjectPositionOutOfRangeError extends ActionError {
  constructor(position: number, lastPosition: number) {
    super(`Project position ${position} is out of range (0 to ${lastPosition})`);
    this.name = "ProjectPositionOutOfRangeError";
  }
}

export class WorkingDirectoryNotFoundError extends ActionError {
  constructor(projectId: number, workingDirectory: string) {
    super(`Project ${projectId} has no working directory ${workingDirectory}`);
    this.name = "WorkingDirectoryNotFoundError";
  }
}

export class TagNotFoundError extends ActionError {
  constructor(tagId: number) {
    super(`Tag ${tagId} does not exist`);
    this.name = "TagNotFoundError";
  }
}

export class TagAlreadyExistsError extends ActionError {
  constructor(tagId: number, name: string) {
    super(`Tag ${tagId} is already named "${name}"`);
    this.name = "TagAlreadyExistsError";
  }
}

export class TagPositionOutOfRangeError extends ActionError {
  constructor(position: number, lastPosition: number) {
    super(`Tag position ${position} is out of range (0 to ${lastPosition})`);
    this.name = "TagPositionOutOfRangeError";
  }
}
