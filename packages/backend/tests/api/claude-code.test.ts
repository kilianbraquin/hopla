import { beforeEach, expect, test } from "vitest";
import { updateSettings } from "../../src/actions/settings.ts";
import { createClaudeCodeRoutes } from "../../src/api/claude-code-routes.ts";
import type { Database } from "../../src/database/client.ts";
import { openTestDatabase } from "../test-database.ts";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["claude-code"] });
});

const SESSION_ID = "50ca5d11-0686-408b-90ae-ac2fad85bb2f";

function createRoutesReadingSessionInfo(
  readSessionInfo: (sessionId: string) => Promise<{ title: string } | undefined>,
) {
  return createClaudeCodeRoutes(database, readSessionInfo);
}

test("GET /integrations/claude-code/sessions/:sessionId returns the title of a session", async () => {
  const readSessionIds: string[] = [];
  const routes = createRoutesReadingSessionInfo(async (sessionId) => {
    readSessionIds.push(sessionId);
    return { title: "Autoplay the next episode" };
  });

  const response = await routes.request(`/integrations/claude-code/sessions/${SESSION_ID}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ title: "Autoplay the next episode" });
  expect(readSessionIds).toEqual([SESSION_ID]);
});

test("GET /integrations/claude-code/sessions/:sessionId answers 404 for a session Claude Code does not know", async () => {
  const routes = createRoutesReadingSessionInfo(async () => undefined);

  const response = await routes.request(`/integrations/claude-code/sessions/${SESSION_ID}`);

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: `Claude Code has no session ${SESSION_ID}` });
});

test("GET /integrations/claude-code/sessions/:sessionId refuses an identifier that is not a UUID", async () => {
  const routes = createRoutesReadingSessionInfo(async () => {
    throw new Error("The session was read");
  });

  const response = await routes.request("/integrations/claude-code/sessions/not-a-session");

  expect(response.status).toBe(400);
});

test("GET /integrations/claude-code/sessions/:sessionId is refused while Claude Code is disabled", async () => {
  updateSettings(database, { enabledIntegrations: ["jira"] });
  const routes = createRoutesReadingSessionInfo(async () => {
    throw new Error("The session was read");
  });

  const response = await routes.request(`/integrations/claude-code/sessions/${SESSION_ID}`);

  expect(response.status).toBe(409);
});
