import { z } from "zod";
import { findTasks, findTasksInput } from "../actions/search-queries.ts";
import { registerTaskActor, registerTaskActorInput } from "../actions/task-actors.ts";
import {
  getTask,
  listTaskDescriptions,
  listTasks,
  listTasksInput,
} from "../actions/task-queries.ts";
import { createTask, createTaskInput, updateTask, updateTaskInput } from "../actions/tasks.ts";
import type { Database } from "../database/client.ts";
import {
  defineTool,
  DESTRUCTIVE_AND_IDEMPOTENT,
  READ_ONLY,
  type ToolRegistration,
} from "./define-tool.ts";

const DEFAULT_LISTED_TASK_COUNT = 50;

// The client lists every task of a view, where an agent that gives no limit would read every
// archived task: the tool alone has a default limit. The subtasks listed under their parent task are
// a matter of the rows of the client.
const listTasksToolInput = listTasksInput.omit({ groupedByParentTask: true }).extend({
  limit: listTasksInput.shape.limit.default(DEFAULT_LISTED_TASK_COUNT),
  withDescription: z
    .boolean()
    .default(false)
    .describe(
      "true gives each task with its whole description, which makes the answer several times longer: narrow the tasks with the filters, or lower the limit when archived tasks are among them",
    ),
});

type TaskSummary = ReturnType<typeof listTasks>[number];

// No tool takes the id of an event of a link.
function toAgentWaitingFor(waitingFor: NonNullable<TaskSummary["waitingFor"]>) {
  if (waitingFor.kind !== "linkActivity") {
    return waitingFor;
  }
  return {
    ...waitingFor,
    links: waitingFor.links.map(({ url, events }) => ({
      url,
      events: events.map(({ id: _id, ...event }) => event),
    })),
  };
}

// An agent reads every character of an answer, and a list repeats each field for every task: the
// summary an agent gets leaves out the color of the project and the creation date, and tells what a
// task waits for, its archiving date, its parent task and the progress of its subtasks only when it
// has them.
function toAgentTaskSummary({
  createdAt: _createdAt,
  parentTask,
  subtaskProgress,
  archivedAt,
  waitingFor,
  project,
  ...task
}: TaskSummary) {
  return {
    ...task,
    ...(waitingFor === null ? {} : { waitingFor: toAgentWaitingFor(waitingFor) }),
    ...(archivedAt === null ? {} : { archivedAt }),
    ...(parentTask === null ? {} : { parentTask }),
    ...(subtaskProgress === null ? {} : { subtaskProgress }),
    project: project === null ? null : { id: project.id, name: project.name },
  };
}

function listAgentTaskSummaries(
  database: Database,
  { withDescription, ...input }: z.output<typeof listTasksToolInput>,
) {
  const taskSummaries = listTasks(database, input).map(toAgentTaskSummary);
  if (!withDescription) {
    return taskSummaries;
  }

  const taskDescriptions = listTaskDescriptions(database, {
    taskIds: taskSummaries.map((task) => task.id),
  });
  const descriptionByTaskId = new Map(
    taskDescriptions.map(({ taskId, description }) => [taskId, description]),
  );
  return taskSummaries.map((task) => ({ ...task, description: descriptionByTaskId.get(task.id) }));
}

function toAgentSubtasks(subtasks: TaskSummary[]) {
  return subtasks.map(({ id, title, status }) => ({ id, title, status }));
}

// The action registers nobody, unlike the tool: a session that reads a subtask does not work on its
// parent task.
function getAgentParentTask(database: Database, parentTaskId: number) {
  const { id, title, status, description, links, subtasks } = getTask(database, {
    taskId: parentTaskId,
  });
  return { id, title, status, description, links, subtasks: toAgentSubtasks(subtasks) };
}

export const taskTools: ToolRegistration[] = [
  defineTool({
    name: "createTask",
    description:
      "Create a task, optionally with its links, its project (projectId, from listProjects), its parent task (parentTaskId, which makes it a subtask, in the project of the parent task whatever the projectId) and its tags (tagIds, from listTags). Returns the id of the new task.",
    inputSchema: createTaskInput,
    run: (database, input) => ({ taskId: createTask(database, input) }),
  }),
  defineTool({
    name: "updateTask",
    description:
      "Change fields of a task. Omitted fields are left as they are, and null clears an optional field. Setting the status to DONE or CANCELED archives the task, setting it back to another status reopens it. Setting another status than WAITING clears waitingFor, with the events of the links it followed: a task that waits for the activity of its links again is only told what others do from then on.",
    inputSchema: updateTaskInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: updateTask,
  }),
  defineTool({
    name: "getTask",
    description:
      "Read a task: its fields, description, links, project and tags. A parent task comes with its subtasks (their id, title and status, archived ones included), and a subtask with its parent task (its id, title, status, description, links and subtasks). When it is in WAITING, the task itself tells what it waits for, when it is known (waitingFor, whose isFulfilled is true once the day or the tasks it waits for have come). For the activity of its links, waitingFor gives each followed link with its events that the user has not seen yet (what others have done there, or checks that failed), the oldest first. The actor reading it joins the actors of the task, not the ones of its parent task.",
    inputSchema: registerTaskActorInput,
    // Registering who reads a task changes nothing of the task: the tool is still a read.
    annotations: READ_ONLY,
    run: (database, input) => {
      registerTaskActor(database, input);
      const {
        actors: _actors,
        awaitedTaskSummaries: _awaitedTaskSummaries,
        followableUrls: _followableUrls,
        subtasks,
        description,
        ...taskSummary
      } = getTask(database, {
        taskId: input.taskId,
      });
      return {
        ...toAgentTaskSummary(taskSummary),
        description,
        ...(taskSummary.parentTask === null
          ? {}
          : { parentTask: getAgentParentTask(database, taskSummary.parentTask.id) }),
        ...(subtasks.length === 0 ? {} : { subtasks: toAgentSubtasks(subtasks) }),
      };
    },
  }),
  defineTool({
    name: "listTasks",
    description: `List tasks, most recently modified first unless a sorting is given, without their description unless withDescription is true, ${DEFAULT_LISTED_TASK_COUNT} at most unless a limit is given. Archived tasks are among them unless they are filtered out. Optional filters, which a task must all match: archived (true for DONE and CANCELED tasks, false for active tasks), a projectId, a tagId (tasks that carry that tag), updatedSince (tasks modified at or after that date and time), anyOfTaskIds (tasks whose ids are known, such as the subtasks of a parent task), anyOfStatuses, anyOfProjectIds and anyOfTagIds (tasks that have one of several statuses, projects or tags, null among the projects keeping the tasks without a project, and among the tags the tasks without a tag), pullRequestNumber (tasks with a link to a GitHub pull request of that number, in any repository), hasSubtasks (true for the parent tasks, false for the tasks without subtasks), and query (tasks that have each of its words, whole or in part, in their title or in one of their links). A subtask is listed with its parent task, and a parent task with the progress of its subtasks (subtaskProgress: the done ones and the total, without the canceled ones). A task in WAITING is listed with what it waits for, when it is known (waitingFor, as getTask gives it).`,
    inputSchema: listTasksToolInput,
    annotations: READ_ONLY,
    run: listAgentTaskSummaries,
  }),
  defineTool({
    name: "findTasks",
    description:
      "Find tasks from words, in any order and whatever the case, or from a task reference such as Hopla#22, which returns that task alone. A task must have each of the words, as a part of its title, whatever the accents, or in one of its links (its URL, or a whole word of it such as the key of a ticket or the number of a pull request). Archived tasks are included. Tasks are returned most recently modified first, without their description (read one with getTask).",
    inputSchema: findTasksInput,
    annotations: READ_ONLY,
    run: (database, input) => findTasks(database, input).map(toAgentTaskSummary),
  }),
];
