import type { TaskActor } from "@/lib/api";

export type ClaudeCodeSessionActor = TaskActor & { sessionId: string };

export function hasClaudeCodeSession(actor: TaskActor): actor is ClaudeCodeSessionActor {
  return actor.tool === "claude-code" && actor.sessionId !== null;
}

export function claudeDesktopSessionLink(sessionId: string): string {
  return `claude://resume?session=${encodeURIComponent(sessionId)}`;
}
