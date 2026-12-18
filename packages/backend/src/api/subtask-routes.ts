import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { CLIENT_ACTOR_ID } from "../actions/actors.ts";
import {
  SubtaskNotFoundError,
  SubtaskPositionOutOfRangeError,
  TaskNotFoundError,
} from "../actions/errors.ts";
import { idSchema } from "../actions/schemas.ts";
import {
  addSubtask,
  addSubtaskInput,
  checkSubtask,
  moveSubtask,
  moveSubtaskInput,
  removeSubtask,
  renameSubtask,
  renameSubtaskInput,
  uncheckSubtask,
} from "../actions/subtasks.ts";
import type { Database } from "../database/client.ts";
import { taskParams } from "./task-params.ts";

const subtaskParams = z.strictObject({ id: z.coerce.number().pipe(idSchema) });

const newSubtaskBody = addSubtaskInput.pick({ title: true });

const subtaskChangeBody = z.union([
  z.strictObject({ checked: z.boolean() }),
  renameSubtaskInput.pick({ title: true }),
]);

const subtaskPositionBody = moveSubtaskInput.pick({ position: true });

function changeSubtask(
  database: Database,
  subtaskId: number,
  change: z.infer<typeof subtaskChangeBody>,
): void {
  const subtaskReference = { actorId: CLIENT_ACTOR_ID, subtaskId };
  if ("title" in change) {
    renameSubtask(database, { ...subtaskReference, title: change.title });
    return;
  }
  const setSubtaskChecked = change.checked ? checkSubtask : uncheckSubtask;
  setSubtaskChecked(database, subtaskReference);
}

export function createSubtaskRoutes(database: Database) {
  return new Hono()
    .post(
      "/tasks/:id/subtasks",
      zValidator("param", taskParams),
      zValidator("json", newSubtaskBody),
      (context) => {
        try {
          const subtaskId = addSubtask(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.json({ id: subtaskId }, 201);
        } catch (error) {
          if (error instanceof TaskNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          throw error;
        }
      },
    )
    .patch(
      "/subtasks/:id",
      zValidator("param", subtaskParams),
      zValidator("json", subtaskChangeBody),
      (context) => {
        try {
          changeSubtask(database, context.req.valid("param").id, context.req.valid("json"));
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof SubtaskNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          throw error;
        }
      },
    )
    .put(
      "/subtasks/:id/position",
      zValidator("param", subtaskParams),
      zValidator("json", subtaskPositionBody),
      (context) => {
        try {
          moveSubtask(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            subtaskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof SubtaskNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof SubtaskPositionOutOfRangeError) {
            return context.json({ error: error.message }, 400);
          }
          throw error;
        }
      },
    )
    .delete("/subtasks/:id", zValidator("param", subtaskParams), (context) => {
      try {
        removeSubtask(database, {
          actorId: CLIENT_ACTOR_ID,
          subtaskId: context.req.valid("param").id,
        });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof SubtaskNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    });
}
