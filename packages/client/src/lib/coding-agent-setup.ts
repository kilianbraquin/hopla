// The backend serves the MCP server on the origin of the application.
export const MCP_SERVER_URL = `${window.location.origin}/mcp`;

export const SETUP_WORKFLOW_PROMPT_NAME = "setup-workflow";

const CLAUDE_CODE_MCP_SERVER_NAME = "hopla";

export const CLAUDE_CODE_MCP_SERVER_COMMAND = `claude mcp add --transport http --scope user ${CLAUDE_CODE_MCP_SERVER_NAME} ${MCP_SERVER_URL}`;

export const CLAUDE_CODE_SETUP_WORKFLOW_COMMAND = `/mcp__${CLAUDE_CODE_MCP_SERVER_NAME}__${SETUP_WORKFLOW_PROMPT_NAME}`;
