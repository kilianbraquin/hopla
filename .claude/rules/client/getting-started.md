---
paths:
  - "packages/client/src/components/getting-started-guide.tsx"
  - "packages/client/src/components/settings/settings-coding-agent.tsx"
  - "packages/client/src/lib/coding-agent-setup.ts"
  - "packages/backend/src/mcp/setup-workflow-prompt.ts"
---

# Getting started guide

- Show the steps of the guide as a numbered list, without a check: Hopla cannot tell whether a workflow was chosen or which integrations are wanted, and a list checked in part passes for one it verifies.
- Show the guide over the rows of the Tasks page until the user hides it, whatever the database holds: neither a first task nor a connected agent hides it.
- Keep what the guide gives to set up an agent in the settings too (`settings-coding-agent.tsx`): the guide is gone once hidden, and the setup may have to be done again.
- Tell what any coding agent needs first, the address of the MCP server and the name of the prompt, and give the command of Claude Code as the one of Claude Code: Hopla is not tied to one agent.
- Name the prompt in `lib/coding-agent-setup.ts` as `mcp/setup-workflow-prompt.ts` registers it, and the server as the README declares it: no check fails when one is renamed alone, and the command the client shows then runs nothing.
