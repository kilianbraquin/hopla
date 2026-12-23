import { MCP_SERVER_NAME, MCP_SERVER_PATH } from "@hopla/backend/coding-agent-setup";

export const CLAUDE_CODE_NAME = "Claude Code";

// The backend serves the MCP server on the origin of the application.
export const MCP_SERVER_URL = `${window.location.origin}${MCP_SERVER_PATH}`;

export const CLAUDE_CODE_MCP_SERVER_COMMAND = `claude mcp add --transport http --scope user ${MCP_SERVER_NAME} ${MCP_SERVER_URL}`;
