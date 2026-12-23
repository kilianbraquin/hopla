---
paths:
  - "packages/client/src/components/settings/settings-coding-agent.tsx"
  - "packages/client/src/lib/coding-agent-setup.ts"
  - "packages/backend/src/actions/getting-started-task-texts.ts"
  - "packages/backend/src/mcp/setup-workflow-prompt.ts"
---

# Setup of a coding agent

- Keep what the getting started tasks give to set up an agent in the settings too (`settings-coding-agent.tsx`): the tasks leave the list once done, and the setup may have to be done again.
- Tell what any coding agent can use first, and give the command of Claude Code as the one of Claude Code: Hopla is not tied to one agent.
- Name the prompt in `lib/coding-agent-setup.ts` and `actions/getting-started-task-texts.ts` as `mcp/setup-workflow-prompt.ts` registers it, and the server as the README declares it: no check fails when one is renamed alone, and what the user copies then runs nothing.
