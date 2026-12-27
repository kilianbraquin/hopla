export const MCP_SERVER_PATH = "/mcp";

export const MCP_SERVER_NAME = "hopla";

export const SETUP_WORKFLOW_PROMPT_NAME = "setup-workflow";

export const CLAUDE_CODE_SETUP_WORKFLOW_COMMAND = `/mcp__${MCP_SERVER_NAME}__${SETUP_WORKFLOW_PROMPT_NAME}`;

export const CODING_AGENT_MESSAGES = {
  en: {
    connection: (mcpServerUrl: string) =>
      `Add the HTTP MCP server ${mcpServerUrl} to your user configuration, under the name ${MCP_SERVER_NAME}`,
    workflow: "Set up my Hopla workflow",
  },
  fr: {
    connection: (mcpServerUrl: string) =>
      `Ajoute le serveur MCP HTTP ${mcpServerUrl} à ta configuration utilisateur, sous le nom ${MCP_SERVER_NAME}`,
    workflow: "Configure mon workflow Hopla",
  },
};
