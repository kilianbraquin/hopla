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

export class SubtaskNotFoundError extends ActionError {
  constructor(subtaskId: number) {
    super(`Subtask ${subtaskId} does not exist`);
    this.name = "SubtaskNotFoundError";
  }
}

export class SubtaskPositionOutOfRangeError extends ActionError {
  constructor(position: number, lastPosition: number) {
    super(`Subtask position ${position} is out of range (0 to ${lastPosition})`);
    this.name = "SubtaskPositionOutOfRangeError";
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
