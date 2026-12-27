import { MCP_SERVER_PATH } from "@hopla/backend/coding-agent-setup";

export const CLAUDE_CODE_NAME = "Claude Code";

// The backend serves the MCP server on the origin of the application.
export const MCP_SERVER_URL = `${window.location.origin}${MCP_SERVER_PATH}`;
