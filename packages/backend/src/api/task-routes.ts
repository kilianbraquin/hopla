import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { CLIENT_ACTOR_ID } from "../actions/actors.ts";
import {
  ParentTaskIsSubtaskError,
  ProjectNotFoundError,
  TagNotFoundError,
  TaskHasSubtasksError,
  TaskIsItsOwnParentError,
  TaskNotFoundError,
  TaskNotWaitingError,
  TaskWaitsForItselfError,
} from "../actions/errors.ts";
import {
  createGettingStartedTasks,
  createGettingStartedTasksInput,
} from "../actions/getting-started-tasks.ts";
import {
  assignParentTask,
  assignParentTaskInput,
  unassignParentTask,
} from "../actions/parent-tasks.ts";
import { dateTimeSchema, statusSchema, taskSortingSchema } from "../actions/schemas.ts";
import { getTask, listTasks, listTasksInput } from "../actions/task-queries.ts";
import {
  createTask,
  createTaskInput,
  deleteTask,
  updateTask,
  updateTaskInput,
} from "../actions/tasks.ts";
import { MCP_SERVER_PATH } from "../coding-agent-setup.ts";
import type { Database } from "../database/client.ts";
import { booleanQueryParam, idQueryParam, repeatedQueryParam } from "./query-params.ts";
import { taskParams } from "./task-params.ts";

const WITHOUT_PROJECT_QUERY_VALUE = "no-project";
const projectIdOrNullQueryParam = z.union([
  z.literal(WITHOUT_PROJECT_QUERY_VALUE).transform(() => null),
  idQueryParam,
]);

const WITHOUT_TAG_QUERY_VALUE = "no-tag";
const tagIdOrNullQueryParam = z.union([
  z.literal(WITHOUT_TAG_QUERY_VALUE).transform(() => null),
  idQueryParam,
]);

const listTasksQuery = z.strictObject({
  archived: booleanQueryParam.optional(),
  projectId: idQueryParam.optional(),
  tagId: idQueryParam.optional(),
  updatedSince: dateTimeSchema.optional(),
  anyOfStatuses: repeatedQueryParam(statusSchema).optional(),
  anyOfProjectIds: repeatedQueryParam(projectIdOrNullQueryParam).optional(),
  anyOfTagIds: repeatedQueryParam(tagIdOrNullQueryParam).optional(),
  pullRequestNumber: idQueryParam.optional(),
  query: listTasksInput.shape.query,
  hasSubtasks: booleanQueryParam.optional(),
  groupedByParentTask: booleanQueryParam.optional(),
  sorting: taskSortingSchema.optional(),
  limit: z.coerce.number().pipe(z.int().positive()).optional(),
});

const newTaskBody = createTaskInput.pick({
  title: true,
  status: true,
  projectId: true,
  parentTaskId: true,
  links: true,
});

const gettingStartedTasksBody = createGettingStartedTasksInput.pick({ locale: true });

const taskChangesBody = updateTaskInput.pick({
  title: true,
  description: true,
  status: true,
  waitingFor: true,
});

const assignedParentTaskBody = assignParentTaskInput.pick({ parentTaskId: true });

export function createTaskRoutes(database: Database) {
  return new Hono()
    .get("/tasks", zValidator("query", listTasksQuery), (context) => {
      try {
        return context.json(listTasks(database, context.req.valid("query")), 200);
      } catch (error) {
        if (error instanceof ProjectNotFoundError || error instanceof TagNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .post("/tasks", zValidator("json", newTaskBody), (context) => {
      try {
        const taskId = createTask(database, {
          ...context.req.valid("json"),
          actorId: CLIENT_ACTOR_ID,
        });
        return context.json({ id: taskId }, 201);
      } catch (error) {
        if (error instanceof ProjectNotFoundError || error instanceof TaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        if (error instanceof ParentTaskIsSubtaskError) {
          return context.json({ error: error.message }, 409);
        }
        throw error;
      }
    })
    .post("/getting-started-tasks", zValidator("json", gettingStartedTasksBody), (context) => {
      createGettingStartedTasks(database, {
        ...context.req.valid("json"),
        actorId: CLIENT_ACTOR_ID,
        mcpServerUrl: `${new URL(context.req.url).origin}${MCP_SERVER_PATH}`,
      });
      return context.body(null, 204);
    })
    .get("/tasks/:id", zValidator("param", taskParams), (context) => {
      try {
        return context.json(getTask(database, { taskId: context.req.valid("param").id }), 200);
      } catch (error) {
        if (error instanceof TaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .patch(
      "/tasks/:id",
      zValidator("param", taskParams),
      zValidator("json", taskChangesBody),
      (context) => {
        try {
          updateTask(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TaskNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof TaskNotWaitingError || error instanceof TaskWaitsForItselfError) {
            return context.json({ error: error.message }, 409);
          }
          throw error;
        }
      },
    )
    .delete("/tasks/:id", zValidator("param", taskParams), (context) => {
      try {
        deleteTask(database, { actorId: CLIENT_ACTOR_ID, taskId: context.req.valid("param").id });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .put(
      "/tasks/:id/parent-task",
      zValidator("param", taskParams),
      zValidator("json", assignedParentTaskBody),
      (context) => {
        try {
          assignParentTask(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TaskNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (
            error instanceof TaskIsItsOwnParentError ||
            error instanceof ParentTaskIsSubtaskError ||
            error instanceof TaskHasSubtasksError
          ) {
            return context.json({ error: error.message }, 409);
          }
          throw error;
        }
      },
    )
    .delete("/tasks/:id/parent-task", zValidator("param", taskParams), (context) => {
      try {
        unassignParentTask(database, {
          actorId: CLIENT_ACTOR_ID,
          taskId: context.req.valid("param").id,
        });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    });
}
