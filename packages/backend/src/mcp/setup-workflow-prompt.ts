import type { McpServer } from "@modelcontextprotocol/server";

const SETUP_WORKFLOW_PROMPT = `Set up how you work with Hopla, my task tracker. Hopla decides none of it: when a piece of work gets a task, what a task holds and who archives it are mine to choose. Ask me the questions below, then write my answers as instructions for your later sessions.

## Before you ask

- Read my global instructions: they tell the language to ask me in and to write the rules in, and what I already decided, which you do not ask again.
- Read the file these instructions go to (see "Where to write"). If my global instructions hold rules about Hopla elsewhere, offer to move them there too. If the file exists or I agree to the move, I am revising my workflow: start each question from the answer these rules hold, and keep in the text the ones no question covers.

## The questions

Ask them a few at a time, with the tool your client has for asking me questions if it has one. The options are starting points, not a closed list: say what each one brings and what it costs, recommend none unless I ask, and take an answer of my own as readily as an option. Skip a question that does not apply to your client.

1. When a piece of work gets a task: every ticket and every piece of work that has something to wait for (a review, an answer, a release) or that goes on in another session; every change to a repository, even one finished within the session; only the work I ask you to track.
2. How freely you write to Hopla: you create and update tasks without asking; you ask before you create a task or archive one.
3. The language of a task: the one its title and its description are written in, which can differ from the language of the code.
4. The form of a title: a few words starting with a verb, without the key of its ticket, which its link holds; the title of its ticket or its pull request as it is.
5. What a description holds: a few free sentences; a summary followed by a short list of labeled points (a cause, a decision, a constraint, an open question) that you keep current.
6. The status of a new task: BACKLOG unless I say it is to be started; the same, but TODO also for a ticket assigned to me or a review asked of me; every task in TODO. With either of the first two, you never move a task from BACKLOG to TODO yourself.
7. A task that waits for something outside (a review, an answer, a release): you note in its description what it waits for when its links do not tell it; you note nothing.
8. A task you find archived for the work at hand: you reopen it; you ask me before you reopen it or create another one.
9. When a task is delivered, and who archives it: delivered once its work is merged, once it is released, or once I say so; then archived by you right away, or only when I ask.
10. The project of a task: you choose it yourself, and it is not always the project of the folder you work in; you ask me.
11. Projects and tags: you create the ones a task needs; you only use the existing ones and tell me when a task fits none.
12. A session and a worktree per task, where your client allows it: you rename the session after its task and give each task that changes a repository a Git worktree of its own, both named in a form I give (Hopla#22 - Add magic link sign-in, hopla-22); neither.

Then ask me one open question: whether there is anything else you must always or never do with Hopla.

## What to write

Write my answers as my instructions to you, in my voice:

- One rule per line, in the imperative, with its reason when the rule alone does not tell it.
- Only what I chose: a question I skipped leaves no rule.
- Nothing the tools of Hopla already tell, such as how a tool is called or what a status means.

Propose these rules too, which no answer changes, and leave out the ones I refuse:

- Search for an existing task before creating one: two tasks for one piece of work split what is known of it.
- Resume an existing task from its description and its links.
- Name a task by its reference (Hopla#22) whenever you mention one.
- Add the pages of the work to its task as its links, as soon as each one exists (a ticket, a pull request, a document).
- Set a task to IN_PROGRESS when work on it starts.
- Never move a started task back to TODO or BACKLOG unless I ask: its status would tell that the work has not started.
- Leave out of a description what Hopla or Git already shows (the progress, the ticket, the pull requests, the state of Git) and what goes out of date (the story of a session, dates).
- Before you hand a task back unfinished, read its description as a session without this conversation would, then add what it lacks and remove what no longer holds.
- Before you cancel a task, write in its description why it is abandoned: nothing else keeps the reason.
- When Hopla cannot be reached, say so and go on with the work.
- Only the main session follows these rules: a subagent reads and changes no task unless its brief asks for it.

## Where to write

In Claude Code, \`~/.claude/rules/hopla.md\`, which every project loads and which holds nothing else: write the whole file again. In another agent, a section named Hopla in the file of its user instructions, which you replace without touching the rest of the file.

Show me the whole text before you write it, with the rules you would remove from elsewhere, and write it once I agree. Then tell me that it applies from the next session, that I can edit it by hand, and that an exception for one project goes in the instructions of that project.`;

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
