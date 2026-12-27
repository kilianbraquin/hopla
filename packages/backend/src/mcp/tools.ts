import type { McpServer } from "@modelcontextprotocol/server";
import type { Database } from "../database/client.ts";
import { actorTools } from "./actor-tools.ts";
import { linkTools } from "./link-tools.ts";
import { parentTaskTools } from "./parent-task-tools.ts";
import { projectTools } from "./project-tools.ts";
import { tagTools } from "./tag-tools.ts";
import { taskTools } from "./task-tools.ts";
import { workflowTools } from "./workflow-tools.ts";
import { workingDirectoryTools } from "./working-directory-tools.ts";

export function registerTools(server: McpServer, database: Database): void {
  const toolRegistrations = [
    ...actorTools,
    ...taskTools,
    ...parentTaskTools,
    ...linkTools,
    ...projectTools,
    ...workingDirectoryTools,
    ...tagTools,
    ...workflowTools,
  ];
  for (const registerTool of toolRegistrations) {
    registerTool(server, database);
  }
}
