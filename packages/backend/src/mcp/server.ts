import { McpServer } from "@modelcontextprotocol/server";
import { SETUP_WORKFLOW_PROMPT_NAME } from "../coding-agent-setup.ts";
import type { Database } from "../database/client.ts";
import { HOPLA_VERSION } from "../version.ts";
import { writeInstructions } from "./instructions.ts";
import { SETUP_WORKFLOW_PROMPT } from "./setup-workflow-prompt.ts";
import { registerTools } from "./tools.ts";

const SERVER_INFO = { name: "hopla", version: HOPLA_VERSION };

function registerSetupWorkflowPrompt(server: McpServer): void {
  server.registerPrompt(
    SETUP_WORKFLOW_PROMPT_NAME,
    {
      title: "Set up the Hopla workflow",
      description:
        "Choose when and how your agent tracks work in Hopla, and write it to its instructions",
    },
    () => ({
      messages: [{ role: "user", content: { type: "text", text: SETUP_WORKFLOW_PROMPT } }],
    }),
  );
}

export function createMcpServer(database: Database, applicationOrigin: string): McpServer {
  const server = new McpServer(SERVER_INFO, {
    instructions: writeInstructions(applicationOrigin),
  });
  registerTools(server, database);
  registerSetupWorkflowPrompt(server);
  return server;
}
