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
- Name choices of policy in the text that the `setupWorkflow` tool answers alone (`mcp/setup-workflow-text.ts`), as it reaches an agent only once the user asks to set up their workflow: the description of the tool keeps an agent from calling it on its own.
- Keep that text a whole workflow that the user can accept in one answer, not a list of questions: a new user cannot answer them before having used Hopla.
- Keep in that text that nothing is written before the user agrees to the whole of it: an agent that writes first can lose rules the user already had.
- Offer the first projects and tasks in that text only when Hopla has no project: the text is asked for again to revise the workflow, and an agent cannot tell for sure that a project without a working directory already exists.
- Keep in that text that no project or task is created before the user agrees to the list of them: no tool deletes what an agent created by mistake.
- Write that text so that it works in any agent, not in Claude Code alone: the tool answers the same one to all of them, and no check fails when it does not hold in another one.
- Change the example of `README.md` ("What it looks like in use") with the rules of that text it follows, such as when a task is created or done: no check fails when it describes the former workflow.
- Define a tool as `run: <action>` when the action returns what the tool answers.
- Declare the hints of a write for what it does: `IDEMPOTENT` when it answers the same once replayed, as Claude Code replays such a call when the connection drops, and `DESTRUCTIVE` when it loses what was stored. A tool that declares nothing passes for destructive and open to the outside.
- Leave out of `toAgentTaskSummary` in `mcp/task-tools.ts` what an agent does not need of a field added to the summary of a task: a field reaches the tools that read tasks unless it is left out there, and an agent reads every character of an answer.
- Keep `getTask` a read that takes an `actorId`: it registers who reads the task, which changes nothing of the task and moves none of its dates.
