import { McpServer } from "@modelcontextprotocol/server";
import type { Database } from "../database/client.ts";
import { writeInstructions } from "./instructions.ts";
import { registerSetupWorkflowPrompt } from "./setup-workflow-prompt.ts";
import { registerTools } from "./tools.ts";

const SERVER_INFO = { name: "hopla", version: "1.0.0" };

export function createMcpServer(database: Database, applicationOrigin: string): McpServer {
  const server = new McpServer(SERVER_INFO, {
    instructions: writeInstructions(applicationOrigin),
  });
  registerTools(server, database);
  registerSetupWorkflowPrompt(server);
  return server;
}
