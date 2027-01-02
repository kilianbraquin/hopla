import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { updateLinkEvents, updateLinkEventsInput } from "../actions/link-events.ts";
import type { Database } from "../database/client.ts";

export function createLinkEventRoutes(database: Database) {
  return new Hono().patch("/link-events", zValidator("json", updateLinkEventsInput), (context) => {
    updateLinkEvents(database, context.req.valid("json"));
    return context.body(null, 204);
  });
}
