import type { TaskActor } from "@/lib/api";
import { CLAUDE_CODE_NAME } from "@/lib/coding-agent-setup";
import { m } from "@/paraglide/messages.js";

// A session is named after its tool, when the tool has a name: its identifier tells the user
// nothing.
function findActorName(actor: TaskActor): string | null {
  if (actor.tool === "client") {
    return m.actor_me();
  }
  return actor.tool === "claude-code" ? CLAUDE_CODE_NAME : null;
}

export function ActorLabel({ actor }: { actor: TaskActor }) {
  const name = findActorName(actor);
  return name === null ? (
    <span className="truncate font-mono text-xs text-muted-foreground">{actor.id}</span>
  ) : (
    <span className="truncate font-medium">{name}</span>
  );
}
