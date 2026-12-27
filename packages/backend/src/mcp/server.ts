import { McpServer } from "@modelcontextprotocol/server";
import type { Database } from "../database/client.ts";
import { HOPLA_VERSION } from "../version.ts";
import { writeInstructions } from "./instructions.ts";
import { registerTools } from "./tools.ts";

const SERVER_INFO = { name: "hopla", version: HOPLA_VERSION };

export function createMcpServer(database: Database, applicationOrigin: string): McpServer {
  const server = new McpServer(SERVER_INFO, {
    instructions: writeInstructions(applicationOrigin),
  });
  registerTools(server, database);
  return server;
}
