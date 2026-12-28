---
paths:
  - "packages/backend/src/mcp/**"
  - "packages/backend/src/actions/schemas.ts"
  - "packages/backend/tests/mcp.test.ts"
---

# MCP server

- Say what a field holds (title, description, link) in the description of its Zod schema in `actions/schemas.ts`, which every tool that takes the field shows, and what a tool does in its own description. Repeat neither in the instructions of the server.
- Keep the instructions (`mcp/instructions.ts`) to what spans several tools and what no tool tells: Claude Code loads them in every session.
- Write no policy in the instructions, the tool descriptions or the field descriptions: when to track work, in which language and form to write a field, and who archives a task are the user's and live in their own instructions.
- Name choices of policy in the text that the `setupWorkflow` tool answers alone (`mcp/setup-workflow-text.ts`), as it reaches an agent only once the user asks to set up their workflow: the description of the tool keeps an agent from calling it on its own. The text recommends a whole workflow, which the agent adapts to the rules the user already has and writes only once the user agrees to the whole text.
- Change the workflow that text recommends with a feature that changes what an agent should do with a task (a status, the parent tasks, what the inbox creates): no check fails when it recommends what the application no longer does.
- Write that text so that it works in any agent, not in Claude Code alone: the tool answers the same one to all of them, and no check fails when it does not hold in another one.
- Define a tool as `run: <action>` when the action returns what the tool answers.
- Declare the hints of a write for what it does: `IDEMPOTENT` when it answers the same once replayed, as Claude Code replays such a call when the connection drops, and `DESTRUCTIVE` when it loses what was stored. A tool that declares nothing passes for destructive and open to the outside.
- Leave out of `toAgentTaskSummary` in `mcp/task-tools.ts` what an agent does not need of a field added to the summary of a task: a field reaches the tools that read tasks unless it is left out there, and an agent reads every character of an answer.
- Keep `getTask` a read that takes an `actorId`: it registers who reads the task, which changes nothing of the task and moves none of its dates.
