export function writeInstructions(applicationOrigin: string): string {
  return `Hopla is the user's personal task tracker: each task has a status, a description and links. When to track work in it, and how far, is given by the user's own instructions.

- Before the first write or getTask of a session, call createActorId once, and pass the actorId it returns in each of them.
- Hopla#22 designates the task whose id is 22: getTask reads it with taskId 22, without a search.
- findTasks finds a task from a part of its title or from one of its links, such as the key of a ticket, and listTasks lists the tasks of a project, of a tag or of a status. To understand several tasks, such as the ones of a project or, by their ids, the subtasks of a parent task, listTasks can give their descriptions in one call. To work on a task, getTask reads it.
- listProjects returns the projects with their description and their working directories, which tell the project a piece of work belongs to.
- No tool deletes a task: DONE and CANCELED archive it, and any other status reopens it.
- A task is shown at ${applicationOrigin}/tasks/<id> and a project at ${applicationOrigin}/projects/<id>: these addresses open the application from outside of it, such as from a reply to the user.`;
}
