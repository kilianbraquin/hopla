import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { ProjectNotFoundError } from "../actions/errors.ts";
import { getSettings, updateSettings, updateSettingsInput } from "../actions/settings.ts";
import type { Database } from "../database/client.ts";

export function createSettingsRoutes(database: Database) {
  return new Hono()
    .get("/settings", (context) => context.json(getSettings(database), 200))
    .patch("/settings", zValidator("json", updateSettingsInput), (context) => {
      try {
        updateSettings(database, context.req.valid("json"));
        return context.body(null, 204);
      } catch (error) {
        if (error instanceof ProjectNotFoundError) {
          return context.json({ error: error.message }, 404);
        }
        throw error;
      }
    });
}
