---
paths:
  - "packages/client/src/components/settings/settings-coding-agent.tsx"
  - "packages/client/src/lib/coding-agent-setup.ts"
  - "packages/backend/src/coding-agent-setup.ts"
  - "packages/backend/src/actions/getting-started-task-texts.ts"
---

# Setup of a coding agent

- Keep what the getting started tasks give to set up an agent in the settings too (`settings-coding-agent.tsx`): the tasks leave the list once done, and the setup may have to be done again.
- Write a message to send to the agent in `CODING_AGENT_MESSAGES` of `packages/backend/src/coding-agent-setup.ts`, in each language, not in the messages of the client: the settings and the getting started tasks give the same one, and no check fails when two copies differ.
- Give what any coding agent can use, not a command of Claude Code: Hopla is not tied to one agent.
- Name the server and the prompt with the constants of `packages/backend/src/coding-agent-setup.ts`, and change the README with them: no check fails when it still gives the old name, and the command the user copies then runs nothing.
