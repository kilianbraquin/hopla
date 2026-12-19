import { findTasks, findTasksInput } from "../actions/search-queries.ts";
import { registerTaskActor, registerTaskActorInput } from "../actions/task-actors.ts";
import { getTask, listTasks, listTasksInput } from "../actions/task-queries.ts";
import { createTask, createTaskInput, updateTask, updateTaskInput } from "../actions/tasks.ts";
import {
  defineTool,
  DESTRUCTIVE_AND_IDEMPOTENT,
  READ_ONLY,
  type ToolRegistration,
} from "./define-tool.ts";

const DEFAULT_LISTED_TASK_COUNT = 50;

// The client lists every task of a view, where an agent that gives no limit would read every
// archived task: the tool alone has a default limit.
const listTasksToolInput = listTasksInput.extend({
  limit: listTasksInput.shape.limit.default(DEFAULT_LISTED_TASK_COUNT),
});

type TaskSummary = ReturnType<typeof listTasks>[number];

// An agent reads every character of an answer, and a list repeats each field for every task: the
// summary an agent gets leaves out the color of the project and the creation date, counts the
// subtasks that remain to check in place of the two subtask counts, and tells neither a count of
// zero nor the archiving date an active task does not have.
function toAgentTaskSummary({
  createdAt: _createdAt,
  subtaskCount,
  checkedSubtaskCount,
  archivedAt,
  project,
  ...task
}: TaskSummary) {
  const remainingSubtaskCount = subtaskCount - checkedSubtaskCount;
  return {
    ...task,
    ...(archivedAt === null ? {} : { archivedAt }),
    ...(remainingSubtaskCount === 0 ? {} : { remainingSubtaskCount }),
    project: project === null ? null : { id: project.id, name: project.name },
  };
}

export const taskTools: ToolRegistration[] = [
  defineTool({
    name: "createTask",
    description:
      "Create a task, optionally with its subtasks, its links, its project (projectId, from listProjects) and its tags (tagIds, from listTags). Returns the id of the new task and its subtasks in order, each with the id that checkSubtask takes.",
    inputSchema: createTaskInput,
    run: (database, input) => {
      const taskId = createTask(database, input);
      const { subtasks } = getTask(database, { taskId });
      return { taskId, subtasks: subtasks.map(({ id, title }) => ({ id, title })) };
    },
  }),
  defineTool({
    name: "updateTask",
    description:
      "Change fields of a task. Omitted fields are left as they are, and null clears an optional field. Setting the status to DONE or CANCELED archives the task, setting it back to another status reopens it.",
    inputSchema: updateTaskInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: updateTask,
  }),
  defineTool({
    name: "getTask",
    description:
      "Read a task: its fields, description, subtasks, links, project and tags. The actor reading it joins the actors of the task.",
    inputSchema: registerTaskActorInput,
    // Registering who reads a task changes nothing of the task: the tool is still a read.
    annotations: READ_ONLY,
    run: (database, input) => {
      registerTaskActor(database, input);
      const {
        actors: _actors,
        description,
        subtasks,
        ...taskSummary
      } = getTask(database, { taskId: input.taskId });
      return {
        ...toAgentTaskSummary(taskSummary),
        description,
        // The order of the subtasks tells the position of each.
        subtasks: subtasks.map(({ position: _position, ...subtask }) => subtask),
      };
    },
  }),
  defineTool({
    name: "listTasks",
    description: `List tasks, most recently modified first unless a sorting is given, without their description (read one with getTask), ${DEFAULT_LISTED_TASK_COUNT} at most unless a limit is given. Archived tasks are among them unless they are filtered out. Optional filters, which a task must all match: archived (true for DONE and CANCELED tasks, false for active tasks), a projectId, a tagId (tasks that carry that tag), updatedSince (tasks modified at or after that date and time), anyOfStatuses, anyOfProjectIds and anyOfTagIds (tasks that have one of several statuses, projects or tags, null among the projects keeping the tasks without a project, and among the tags the tasks without a tag), and pullRequestNumber (tasks with a link to a GitHub pull request of that number, in any repository).`,
    inputSchema: listTasksToolInput,
    annotations: READ_ONLY,
    run: (database, input) => listTasks(database, input).map(toAgentTaskSummary),
  }),
  defineTool({
    name: "findTasks",
    description:
      "Find tasks from a part of the title, from one of their links (its URL, or a whole word of it such as the key of a ticket or the number of a pull request), or from a task reference such as Hopla#22, which returns that task alone. Archived tasks are included. Tasks are returned most recently modified first, without their description (read one with getTask).",
    inputSchema: findTasksInput,
    annotations: READ_ONLY,
    run: (database, input) => findTasks(database, input).map(toAgentTaskSummary),
  }),
];
