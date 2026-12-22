import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { claudeCodeSessionIdSchema } from "../actions/schemas.ts";
import type { Database } from "../database/client.ts";
import { readSessionInfo, type SessionInfo } from "../integrations/claude-code/session-info.ts";
import { requireEnabledIntegration } from "./enabled-integration.ts";

export function createClaudeCodeRoutes(
  database: Database,
  readClaudeCodeSessionInfo: (sessionId: string) => Promise<SessionInfo | undefined> = (
    sessionId,
  ) => readSessionInfo(sessionId),
) {
  return new Hono()
    .use("/integrations/claude-code/*", requireEnabledIntegration(database, "claude-code"))
    .get(
      "/integrations/claude-code/sessions/:sessionId",
      zValidator("param", z.object({ sessionId: claudeCodeSessionIdSchema })),
      async (context) => {
        const { sessionId } = context.req.valid("param");
        const sessionInfo = await readClaudeCodeSessionInfo(sessionId);
        if (sessionInfo === undefined) {
          return context.json({ error: `Claude Code has no session ${sessionId}` }, 404);
        }
        return context.json(sessionInfo, 200);
      },
    );
}
