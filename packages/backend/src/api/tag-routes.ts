import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { CLIENT_ACTOR_ID } from "../actions/actors.ts";
import {
  TagAlreadyExistsError,
  TagNotFoundError,
  TagPositionOutOfRangeError,
  TaskNotFoundError,
} from "../actions/errors.ts";
import { idSchema } from "../actions/schemas.ts";
import {
  assignTag,
  createTag,
  createTagInput,
  deleteTag,
  listTagsWithActiveTaskCount,
  moveTag,
  moveTagInput,
  renameTag,
  renameTagInput,
  unassignTag,
} from "../actions/tags.ts";
import type { Database } from "../database/client.ts";

const tagParams = z.strictObject({ id: z.coerce.number().pipe(idSchema) });

const taskTagParams = z.strictObject({
  id: z.coerce.number().pipe(idSchema),
  tagId: z.coerce.number().pipe(idSchema),
});
const newTagBody = createTagInput.omit({ actorId: true });
const tagChangesBody = renameTagInput.pick({ name: true });
const tagPositionBody = moveTagInput.pick({ position: true });

export function createTagRoutes(database: Database) {
  return new Hono()
    .get("/tags", (context) => context.json(listTagsWithActiveTaskCount(database), 200))
    .post("/tags", zValidator("json", newTagBody), (context) => {
      try {
        const tagId = createTag(database, {
          ...context.req.valid("json"),
          actorId: CLIENT_ACTOR_ID,
        });
        return context.json({ id: tagId }, 201);
      } catch (error) {
        if (error instanceof TagAlreadyExistsError) {
          return context.json({ error: error.message }, 409);
        }
        throw error;
      }
    })
    .patch(
      "/tags/:id",
      zValidator("param", tagParams),
      zValidator("json", tagChangesBody),
      (context) => {
        try {
          renameTag(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            tagId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TagNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof TagAlreadyExistsError) {
            return context.json({ error: error.message }, 409);
          }
          throw error;
        }
      },
    )
    .put(
      "/tags/:id/position",
      zValidator("param", tagParams),
      zValidator("json", tagPositionBody),
      (context) => {
        try {
          moveTag(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            tagId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TagNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof TagPositionOutOfRangeError) {
            return context.json({ error: error.message }, 400);
          }
          throw error;
        }
      },
    )
    .delete("/tags/:id", zValidator("param", tagParams), (context) => {
      try {
        deleteTag(database, { actorId: CLIENT_ACTOR_ID, tagId: context.req.valid("param").id });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TagNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .put("/tasks/:id/tags/:tagId", zValidator("param", taskTagParams), (context) => {
      try {
        const { id: taskId, tagId } = context.req.valid("param");
        assignTag(database, { actorId: CLIENT_ACTOR_ID, taskId, tagId });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TaskNotFoundError || error instanceof TagNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    })
    .delete("/tasks/:id/tags/:tagId", zValidator("param", taskTagParams), (context) => {
      try {
        const { id: taskId, tagId } = context.req.valid("param");
        unassignTag(database, { actorId: CLIENT_ACTOR_ID, taskId, tagId });
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof TaskNotFoundError || error instanceof TagNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    });
}
