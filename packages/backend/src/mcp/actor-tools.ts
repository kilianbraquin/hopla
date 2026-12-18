import { createActorId, createActorIdInput } from "../actions/actors.ts";
import { defineTool, type ToolRegistration } from "./define-tool.ts";

export const actorTools: ToolRegistration[] = [
  defineTool({
    name: "createActorId",
    description:
      "Register this session as an actor and get the identifier to pass as actorId in every write and in getTask. Call it once at the start of a session and reuse the value. The same tool and sessionId always return the same identifier.",
    inputSchema: createActorIdInput,
    run: (database, input) => ({ actorId: createActorId(database, input) }),
  }),
];
