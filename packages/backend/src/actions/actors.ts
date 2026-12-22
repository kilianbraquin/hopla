import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { actors } from "../database/schema.ts";
import { claudeCodeSessionIdSchema, sessionIdSchema, toolSchema } from "./schemas.ts";

export const CLIENT_ACTOR_ID = "client";

function generateActorId(): string {
  return `agent-${randomBytes(4).toString("hex")}`;
}

export const createActorIdInput = z
  .strictObject({
    tool: toolSchema,
    sessionId: sessionIdSchema.optional(),
  })
  .refine(
    ({ tool, sessionId }) =>
      tool !== "claude-code" || claudeCodeSessionIdSchema.safeParse(sessionId).success,
    "claude-code needs the sessionId of its session: pass the UUID that the command echo $CLAUDE_CODE_SESSION_ID prints, or register with the tool other when the session has no shell to run it",
  );

export function createActorId(
  database: Database,
  input: z.input<typeof createActorIdInput>,
): string {
  const { tool, sessionId } = createActorIdInput.parse(input);

  return database.transaction((transaction) => {
    if (sessionId !== undefined) {
      const actorOfSession = transaction
        .select({ id: actors.id })
        .from(actors)
        .where(and(eq(actors.tool, tool), eq(actors.sessionId, sessionId)))
        .get();
      if (actorOfSession !== undefined) {
        return actorOfSession.id;
      }
    }

    const id = generateActorId();
    transaction.insert(actors).values({ id, tool, sessionId, createdAt: new Date() }).run();
    return id;
  });
}
