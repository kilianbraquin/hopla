import type {
  McpServer,
  StandardSchemaWithJSON,
  ToolAnnotations,
} from "@modelcontextprotocol/server";
import { ActionError } from "../actions/errors.ts";
import type { Database } from "../database/client.ts";

export type ToolRegistration = (server: McpServer, database: Database) => void;

export const READ_ONLY: ToolAnnotations = { readOnlyHint: true };

// Claude Code replays an idempotent call once when the connection drops before the
// answer: only the writes that answer the same when replayed are marked.
export const IDEMPOTENT: ToolAnnotations = { idempotentHint: true };

// A write is destructive once it loses what was stored, as nothing keeps what a change was: it
// removes a link, or replaces a text, a URL or the project of a task. A write that only adds is
// not, nor is one the opposite tool undoes (taking a tag off a task).
export const DESTRUCTIVE: ToolAnnotations = { destructiveHint: true };
export const DESTRUCTIVE_AND_IDEMPOTENT: ToolAnnotations = { ...DESTRUCTIVE, ...IDEMPOTENT };

// The MCP specification takes a tool that declares nothing for destructive and open to the
// outside: every tool declares its four hints, and none reaches anything but the database.
const WRITE_THAT_ONLY_ADDS: ToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

function writeAnswer(result: unknown): string {
  if (result === undefined) {
    return "Done";
  }
  return typeof result === "string" ? result : JSON.stringify(result);
}

export function defineTool<Input>({
  name,
  description,
  inputSchema,
  annotations,
  run,
}: {
  name: string;
  description: string;
  inputSchema: StandardSchemaWithJSON<unknown, Input>;
  annotations?: ToolAnnotations;
  run: (database: Database, input: Input) => unknown;
}): ToolRegistration {
  return (server, database) => {
    const hints = { ...WRITE_THAT_ONLY_ADDS, ...annotations };
    server.registerTool(name, { description, inputSchema, annotations: hints }, (input) => {
      try {
        const result = run(database, input);
        return { content: [{ type: "text", text: writeAnswer(result) }] };
      } catch (error) {
        // The SDK turns any thrown error into a tool error for the agent, so an
        // unexpected one would otherwise leave no trace on the server.
        if (!(error instanceof ActionError)) {
          console.error(error);
        }
        throw error;
      }
    });
  };
}
