import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { CLIENT_ACTOR_ID } from "../actions/actors.ts";
import {
  ProjectNotFoundError,
  ProjectPositionOutOfRangeError,
  SubtaskProjectError,
  TaskNotFoundError,
} from "../actions/errors.ts";
import {
  assignProject,
  assignProjectInput,
  createProject,
  createProjectInput,
  deleteProject,
  listProjectsWithActiveTaskCount,
  moveProject,
  moveProjectInput,
  unassignProject,
  updateProject,
  updateProjectInput,
} from "../actions/projects.ts";
import { idSchema } from "../actions/schemas.ts";
import type { Database } from "../database/client.ts";
import { taskParams } from "./task-params.ts";

const assignedProjectBody = assignProjectInput.pick({ projectId: true });
const projectParams = z.strictObject({ id: z.coerce.number().pipe(idSchema) });
const newProjectBody = createProjectInput.omit({ actorId: true });
const projectChangesBody = updateProjectInput.omit({ actorId: true, projectId: true });
const projectPositionBody = moveProjectInput.pick({ position: true });

export function createProjectRoutes(database: Database) {
  return new Hono()
    .get("/projects", (context) => context.json(listProjectsWithActiveTaskCount(database), 200))
    .post("/projects", zValidator("json", newProjectBody), (context) => {
      const projectId = createProject(database, {
        ...context.req.valid("json"),
        actorId: CLIENT_ACTOR_ID,
      });
      return context.json({ id: projectId }, 201);
    })
    .patch(
      "/projects/:id",
      zValidator("param", projectParams),
      zValidator("json", projectChangesBody),
      (context) => {
        try {
          updateProject(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            projectId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof ProjectNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          throw error;
        }
      },
    )
    .delete("/projects/:id", zValidator("param", projectParams), (context) => {
      try {
        deleteProject(database, {
          actorId: CLIENT_ACTOR_ID,
          projectId: context.req.valid("param").id,
        });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof ProjectNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .put(
      "/projects/:id/position",
      zValidator("param", projectParams),
      zValidator("json", projectPositionBody),
      (context) => {
        try {
          moveProject(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            projectId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof ProjectNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof ProjectPositionOutOfRangeError) {
            return context.json({ error: error.message }, 400);
          }
          throw error;
        }
      },
    )
    .put(
      "/tasks/:id/project",
      zValidator("param", taskParams),
      zValidator("json", assignedProjectBody),
      (context) => {
        try {
          assignProject(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TaskNotFoundError || error instanceof ProjectNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof SubtaskProjectError) {
            return context.json({ error: error.message }, 409);
          }
          throw error;
        }
      },
    )
    .delete("/tasks/:id/project", zValidator("param", taskParams), (context) => {
      try {
        unassignProject(database, {
          actorId: CLIENT_ACTOR_ID,
          taskId: context.req.valid("param").id,
        });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        if (error instanceof SubtaskProjectError) {
          return context.json({ error: error.message }, 409);
        }
        throw error;
      }
    });
}
