import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { CLIENT_ACTOR_ID } from "../actions/actors.ts";
import { LinkAlreadyExistsError, LinkNotFoundError, TaskNotFoundError } from "../actions/errors.ts";
import {
  addLink,
  addLinkInput,
  removeLink,
  removeLinkInput,
  updateLink,
  updateLinkInput,
} from "../actions/links.ts";
import type { Database } from "../database/client.ts";
import { taskParams } from "./task-params.ts";

const newLinkBody = addLinkInput.pick({ url: true });

const linkChangeBody = updateLinkInput.pick({ url: true, newUrl: true });

const removedLinkBody = removeLinkInput.pick({ url: true });

export function createLinkRoutes(database: Database) {
  return new Hono()
    .post(
      "/tasks/:id/links",
      zValidator("param", taskParams),
      zValidator("json", newLinkBody),
      (context) => {
        try {
          addLink(database, {
            ...context.req.valid("json"),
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
      },
    )
    .patch(
      "/tasks/:id/links",
      zValidator("param", taskParams),
      zValidator("json", linkChangeBody),
      (context) => {
        try {
          updateLink(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TaskNotFoundError || error instanceof LinkNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          if (error instanceof LinkAlreadyExistsError) {
            return context.json({ error: error.message }, 409);
          }
          throw error;
        }
      },
    )
    .delete(
      "/tasks/:id/links",
      zValidator("param", taskParams),
      zValidator("json", removedLinkBody),
      (context) => {
        try {
          removeLink(database, {
            ...context.req.valid("json"),
            actorId: CLIENT_ACTOR_ID,
            taskId: context.req.valid("param").id,
          });
          return context.body(null, 204);
        } catch (error) {
          if (error instanceof TaskNotFoundError || error instanceof LinkNotFoundError) {
            return context.json({ error: error.message }, 404);
          }
          throw error;
        }
      },
    );
}
