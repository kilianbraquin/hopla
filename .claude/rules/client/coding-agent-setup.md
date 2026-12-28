---
paths:
  - "packages/client/src/components/settings/settings-coding-agent.tsx"
  - "packages/backend/src/coding-agent-setup.ts"
  - "packages/backend/src/actions/getting-started-task-texts.ts"
---

# Setup of a coding agent

- Keep what the getting started tasks give to set up an agent in the settings too (`settings-coding-agent.tsx`): the tasks leave the list once done, and the setup may have to be done again.
- Write a message that the settings and the getting started tasks both give to send to the agent in `CODING_AGENT_MESSAGES` of `packages/backend/src/coding-agent-setup.ts`, in each language, not in the messages of the client: no check fails when two copies differ.
- Tell what any coding agent can use first: Hopla is not tied to one agent.
- Change the README with the English messages of `CODING_AGENT_MESSAGES`, the name of the server and the title of the task that gives them: it copies all of them, and no check fails when it still gives the old ones.
