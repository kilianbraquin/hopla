import { expect, test } from "vitest";
import { readSessionInfo } from "../../../src/integrations/claude-code/session-info.ts";

const SESSION_ID = "50ca5d11-0686-408b-90ae-ac2fad85bb2f";

test("readSessionInfo returns the title Claude Code shows for a session", async () => {
  const readSessionIds: string[] = [];

  const sessionInfo = await readSessionInfo(SESSION_ID, async (sessionId) => {
    readSessionIds.push(sessionId);
    return { summary: "Autoplay the next episode" };
  });

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
  expect(readSessionIds).toEqual([SESSION_ID]);
});

test("readSessionInfo returns nothing for a session Claude Code does not know", async () => {
  const sessionInfo = await readSessionInfo(SESSION_ID, async () => undefined);

  expect(sessionInfo).toBeUndefined();
});
