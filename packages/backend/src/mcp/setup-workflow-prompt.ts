import type { McpServer } from "@modelcontextprotocol/server";

const SETUP_WORKFLOW_PROMPT = `Set up how you work with Hopla, my task tracker. Hopla decides none of it: when a piece of work gets a task, what a task holds and who archives it are mine to choose. Ask me the questions below, then write my answers as instructions for your later sessions.

## Before you ask

- Read the file these instructions go to (see "Where to write"). If it exists, I am revising my workflow: start each question from the answer the file holds.
- Read my global instructions: they tell the language to ask me in and to write the rules in, and what I already decided, which you do not ask again.

## The questions

Ask them a few at a time, with the tool your client has for asking me questions if it has one. The options are starting points, not a closed list: say what each one brings and what it costs, recommend none unless I ask, and take an answer of my own as readily as an option. Skip a question that does not apply to your client.

1. When a piece of work gets a task: every ticket and every piece of work that has something to wait for (a review, an answer, a release) or that goes on in another session; every change to a repository, even one finished within the session; only the work I ask you to track.
2. How freely you write to Hopla: you create and update tasks without asking; you ask before you create a task or archive one.
3. The language of a task: the one its title, its description and its subtasks are written in, which can differ from the language of the code.
4. When a task is delivered, and who archives it: delivered once its work is merged, once it is released, or once I say so; then archived by you right away, or only when I ask.
5. What the subtasks are: your plan, which you write and check as you go; my own notes, which you never create, check or remove unless I ask; nothing you use.
6. What a description holds: a few free sentences; a summary followed by a short list of labeled points (a cause, a decision, a constraint, an open question) that you keep current.
7. Projects and tags: you create the ones a task needs; you only use the existing ones and tell me when a task fits none.
8. A session and a worktree per task, where your client allows it: you rename the session after its task and give each task that changes a repository a Git worktree of its own; neither.

Then ask me one open question: whether there is anything else you must always or never do with Hopla.

## What to write

Write my answers as my instructions to you, in my voice:

- One rule per line, in the imperative, with its reason when the rule alone does not tell it.
- Only what I chose: a question I skipped leaves no rule.
- Nothing the tools of Hopla already tell, such as how a tool is called or what a status means.

Propose these rules too, which no answer changes, and leave out the ones I refuse:

- Search for an existing task before creating one: two tasks for one piece of work split what is known of it.
- Name a task by its reference (Hopla#22) whenever you mention one.
- Add the pages of the work to its task as its links, as soon as each one exists (a ticket, a pull request, a document).
- Set a task to IN_PROGRESS when work on it starts, and to WAITING once it cannot move forward without something external, saying what it waits for.
- When Hopla cannot be reached, say so and go on with the work.
- Only the main session follows these rules: a subagent reads and changes no task unless its brief asks for it.

## Where to write

In Claude Code, \`~/.claude/rules/hopla.md\`, which every project loads and which holds nothing else: write the whole file again. In another agent, a section named Hopla in the file of its user instructions, which you replace without touching the rest of the file.

Show me the whole text before you write it, and write it once I agree. Then tell me that it applies from the next session, that I can edit it by hand, and that an exception for one project goes in the instructions of that project.`;

export function registerSetupWorkflowPrompt(server: McpServer): void {
  server.registerPrompt(
    "setup-workflow",
    {
      title: "Set up the Hopla workflow",
      description:
        "Choose when and how your agent tracks work in Hopla, and write it to its instructions",
    },
    () => ({
      messages: [{ role: "user", content: { type: "text", text: SETUP_WORKFLOW_PROMPT } }],
    }),
  );
}
