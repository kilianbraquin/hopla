import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import {
  listSignaledTasks,
  updateLinkObservationSeenValues,
  updateLinkObservationSeenValuesInput,
} from "../actions/link-observations.ts";
import {
  ignoreTaskSuggestions,
  ignoreTaskSuggestionsInput,
  listTaskSuggestions,
  restoreTaskSuggestions,
} from "../actions/task-suggestions.ts";
import type { Database } from "../database/client.ts";
import type { Synchronizer } from "../synchronization/synchronizer.ts";

const taskSuggestionsChangeBody = ignoreTaskSuggestionsInput.extend({ ignored: z.boolean() });

export function createInboxRoutes(database: Database, synchronizer: Synchronizer) {
  return new Hono()
    .get("/inbox", (context) =>
      context.json(
        {
          signaledTasks: listSignaledTasks(database),
          taskSuggestions: listTaskSuggestions(database),
          synchronization: synchronizer.getLastSynchronization(),
        },
        200,
      ),
    )
    .post("/inbox/synchronization", async (context) => {
      await synchronizer.synchronize();
      return context.body(null, 204);
    })
    .patch(
      "/inbox/link-observations",
      zValidator("json", updateLinkObservationSeenValuesInput),
      (context) => {
        updateLinkObservationSeenValues(database, context.req.valid("json"));
        return context.body(null, 204);
      },
    )
    .patch("/inbox/task-suggestions", zValidator("json", taskSuggestionsChangeBody), (context) => {
      const { urls, ignored } = context.req.valid("json");
      const setTaskSuggestionsIgnored = ignored ? ignoreTaskSuggestions : restoreTaskSuggestions;
      setTaskSuggestionsIgnored(database, { urls });
      return context.body(null, 204);
    });
}
