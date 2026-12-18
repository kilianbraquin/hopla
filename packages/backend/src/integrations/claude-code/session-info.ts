import type { SDKSessionInfo } from "@anthropic-ai/claude-agent-sdk";

type SessionInfoReader = (
  sessionId: string,
) => Promise<Pick<SDKSessionInfo, "summary"> | undefined>;

async function readWithSdk(sessionId: string) {
  // Imported on first use: the application starts without the SDK, and never loads it while
  // the integration is disabled.
  const { getSessionInfo } = await import("@anthropic-ai/claude-agent-sdk");
  return getSessionInfo(sessionId);
}

export type SessionInfo = { title: string };

// Claude Code only knows the sessions that ran on this machine: any other one has no info.
export async function readSessionInfo(
  sessionId: string,
  read: SessionInfoReader = readWithSdk,
): Promise<SessionInfo | undefined> {
  const sessionInfo = await read(sessionId);
  // The summary is the title Claude Code shows: the one the user gave the session, the one it
  // generated or, without either, the first prompt.
  return sessionInfo === undefined ? undefined : { title: sessionInfo.summary };
}
