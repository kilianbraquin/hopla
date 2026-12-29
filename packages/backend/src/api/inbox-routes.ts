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
  markTaskSuggestionsSeen,
  markTaskSuggestionsSeenInput,
  restoreTaskSuggestions,
} from "../actions/task-suggestions.ts";
import type { Database } from "../database/client.ts";
import type { Synchronizer } from "../synchronization/synchronizer.ts";

const taskSuggestionsChangeBody = z.union([
  ignoreTaskSuggestionsInput.extend({ ignored: z.boolean() }),
  markTaskSuggestionsSeenInput.extend({ seen: z.literal(true) }),
]);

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
      const change = context.req.valid("json");
      const { urls } = change;
      if ("seen" in change) {
        markTaskSuggestionsSeen(database, { urls });
      } else if (change.ignored) {
        ignoreTaskSuggestions(database, { urls });
      } else {
        restoreTaskSuggestions(database, { urls });
      }
      return context.body(null, 204);
    });
}
