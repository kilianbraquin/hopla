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
- Name choices of policy in the `setup-workflow` prompt alone (`mcp/setup-workflow-prompt.ts`), as it reaches an agent only once the user runs it, sends its text copied from the settings, or asks for it, which the `setupWorkflow` tool answers: its description keeps an agent from calling it on its own. It recommends none of the options of its questions, and the rules it proposes without a question are written once the user agrees to the whole text.
- Write the text of the `setup-workflow` prompt so that it works once pasted in any agent, without an argument or anything else that only an MCP prompt has: the settings copy it for the agents that do not support MCP prompts, and no check fails when it does not hold there.
- Define a tool as `run: <action>` when the action returns what the tool answers.
- Declare the hints of a write for what it does: `IDEMPOTENT` when it answers the same once replayed, as Claude Code replays such a call when the connection drops, and `DESTRUCTIVE` when it loses what was stored. A tool that declares nothing passes for destructive and open to the outside.
- Leave out of `toAgentTaskSummary` in `mcp/task-tools.ts` what an agent does not need of a field added to the summary of a task: a field reaches the tools that read tasks unless it is left out there, and an agent reads every character of an answer.
- Keep `getTask` a read that takes an `actorId`: it registers who reads the task, which changes nothing of the task and moves none of its dates.
