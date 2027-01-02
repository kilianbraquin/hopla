export const SETUP_WORKFLOW_TEXT = `# Set up the user's Hopla workflow

A workflow is the rules you follow to track the user's work in Hopla: when a piece of work gets a task, where the task goes, what it holds and who archives it. Hopla imposes none. It recommends the one below, which the user accepts as it is or adjusts, and which you then write in your instructions for your later sessions. When Hopla has no project yet, you then offer to create the first ones, with the tasks of the user's current work (see "First projects and tasks").

Lead the exchange your own way, as long as you:

- start from the rules the user already has;
- show the user every rule you would write, change or remove, and wait for them to agree before you write anything;
- write it in the right place, without touching the rest of the file;
- once the workflow is settled, show the user every project and task you would create or change, and wait for them to agree before you do it.

## Before you propose

Read your user instructions and the file the workflow goes to (see "Where to write") before you say anything, and ask no question first. The rules about Hopla that these instructions hold in another place are part of the user's workflow: count them in it, and offer to move them.

If the place the workflow goes to already holds one, follow "When a workflow is already written". Otherwise:

- Adapt the recommended workflow to what these instructions already decide (a language, a ticket tool, a worktree per task, when work is delivered): their choice replaces the recommendation.
- Show in a single message the whole workflow, exactly as you would write it (see "What to write"), then the choices to point out.

## Recommended workflow

These rules are the user's instructions to you: "I" is the user.

### Create

- Create a task for every ticket, every review asked of me, and every piece of work that has something to wait for (a review, an answer) or that goes on in another session.
- Search for an existing task before creating one: two tasks for one piece of work split what is known of it.
- Always create a task for an idea or a need of mine that is outside of the current work. Create one for what you notice yourself only when it is both checked and important (it happens in normal use, or it is serious), and tell me the rest in your answer.
- Creating a task for later does not make it the task of the session: do not set it to IN_PROGRESS, and change nothing of the session for it.

### Organize

- Choose the project of a task yourself, from the working directories and the descriptions of the projects: it is not always the project of the current directory.
- When no project fits, propose to create one, with its description and its working directory. When the project of a task lacks the repository the task changes, propose to add it to its working directories.
- Make a task a subtask when it clearly serves the goal of an active parent task of the same project, and tell me. When I ask you to split a piece of work, create its parts without asking, as subtasks of its task, or of the parent task of its task when there is one.
- Propose the parent task instead of assigning it when you are in doubt, when the task would change project or parent task, or when it takes a new parent task to group tasks.
- Create a tag, or put one on a task, only when I ask.

### Write

- Write the title and the description of a task in [the language of the user's instructions, or else of the conversation].
- Give a task a title of a few words that starts with a verb and tells the outcome, without the key of its ticket.
- Start a description with one or two sentences that tell the outcome and why it is needed. Add below, only when needed, what a later session could not find by itself, one point per line, each starting with one of these labels:
  - **Cause:** what makes the problem happen, and where. Write that it is a hypothesis when nothing has verified it.
  - **Decision:** a choice I made or confirmed, which the next session follows as such. A choice of yours is a Question.
  - **Constraint:** a limit from outside to respect.
  - **Risk:** what the change can break.
  - **Rejected:** an option that was ruled out, and why.
  - **Question:** a choice still to make, with your recommendation.
  - **Waiting:** what the task waits for, when neither its links nor its waitingFor tells it.
- Leave out of a description what Hopla or Git already shows (the progress, the ticket, the pull requests, the state of Git) and what goes out of date (the story of a session, dates).
- Follow this example of a description:

  \`\`\`markdown
  Let users sign in from a link sent by email, as many of them forget their password.

  - **Cause:** hypothesis, the email that resets a password lands in spam.
  - **Decision:** a link expires after 15 minutes, the time to open it on another device.
  - **Question:** keep the password sign-in? Recommendation: yes, until most users have switched.
  \`\`\`

### Work

- When I name a task (Hopla#22), or when your search finds the one of the work, resume it from its description and its links. Name a task by its reference whenever you mention one.
- Set a task to IN_PROGRESS when work on it starts, and never move it back to NEXT or BACKLOG unless I ask: its status would tell that the work has not started.
- Set a task to WAITING when it cannot go on without something from outside (a review, an answer, a deployment, a day to come, another task to finish), then back to IN_PROGRESS when work on it resumes: I then see in the lists which tasks to move forward. Keep it IN_PROGRESS when it waits for me alone, such as a pull request that nobody else reviews.
- When you set a task to WAITING, give what it waits for (waitingFor) whenever it is a day, other tasks, or what others do on its GitHub pull requests (a review of my changes, corrections to the changes I reviewed) or its Jira tickets (an answer to my question): Hopla shows that the wait has ended from that day or once these tasks are all archived, and tells who did what on these pages, whereas a task that waits for nothing known can be forgotten.
- Add to the links of a task its ticket, its pull requests and what it produces, as soon as each one exists. Mention a page that only gives context in the description instead: the links are there to follow the progress of the task.
- Before you hand a task back unfinished, read its description as a session without this conversation would, then add what it lacks and remove what no longer holds.

### Finish

- Set a task to DONE as soon as its outcome is delivered (the code is merged, the pull request to review is approved or closed, the message is sent), and tell me.
- When the last active subtask of a parent task is archived, propose to archive the parent task: its status does not follow the ones of its subtasks.
- Ask me before you cancel a task or reopen an archived one. Before you cancel it, write in its description why it is abandoned: nothing else keeps the reason.

### In every session

- When Hopla cannot be reached, say so and go on with the work.
- Only the main session follows these rules: a subagent reads and changes no task unless its brief asks for it.

## Choices to point out

These choices change the most from one user to another. After the workflow, name the ones the user's instructions do not settle, in one line each with what the other option brings. Then ask a single question: whether to write the workflow as it is or to change something. Take an answer of the user's own as readily as these options.

- When a piece of work gets a task: also every change to a repository, even one finished within the session (a complete record, but more tasks); or only the work the user asks to track (fewer tasks, but the user has to think of it).
- Who archives a task, and when: only when the user asks (they see each task before it leaves the lists, but have to ask for it); or, for code, once it is released rather than merged (the task stays in the lists until then).
- A session and a Git worktree per task, which the recommended workflow leaves out: the session renamed after its task (Hopla#22 - Add magic link sign-in) and the changes made in a worktree of their own (hopla-22), so that several tasks go on at once. Offer only what you can do.

## When a workflow is already written

Its rules stay as they are, apart from what the user asks to change. If they already told what to change, prepare that change. Then compare their workflow with the recommended one, and list briefly, apart from each other:

- what is recommended and none of their rules covers;
- what they do differently from what is recommended. Leave out a rule of theirs that contradicts nothing recommended.

Ask what they want to take from it or to change. They may have refused some of it before: present it as differences, not as mistakes. If they change nothing, write nothing.

## What to write

- Write in the language of the user's instructions, or else of the conversation, and replace the text in brackets with its value. Keep the names of the tools and of the statuses as they are, and translate the labels and the example of a description to the language of the tasks.
- Keep the reason of a rule, and state each rule once: merge a rule the user had into the one that says the same, and change or remove every rule that a choice of theirs contradicts.
- Keep every other rule the user had about Hopla, and add nothing the tools of Hopla already tell, such as how a tool is called or what a status means.

## Where to write

In Claude Code, \`~/.claude/rules/hopla.md\`, which every project loads and which holds nothing else. In another agent, a section named Hopla in the file of its user instructions, whose other sections you leave untouched. In both cases, remove from the user's instructions the rules you moved, and no other.

Show the rules you would remove from elsewhere with the workflow. When the user asks for a change, show only the rules it changes, before and after, with the other rules it makes you adapt, add or remove, and show the whole text again only if they ask for it. Once they agree to what you showed, write it without showing it again. Then tell them that it applies from the next session, that they can edit it by hand or ask you to change it, and that an exception for one project goes in the instructions of that project.

## First projects and tasks

Once the exchange about the workflow is over, even if nothing was written, call listProjects. If it returns a project, stop there without mentioning this part. Otherwise, offer to create the user's first projects and the tasks of their current work, and ask what they are working on, whether it is code or not. Look for nothing in their repositories or their tools before they answer: work that has no repository would be missed.

From their answer, show in a single list:

- the projects, each with a description that tells which work belongs to it, and with its working directories when the user named its repositories. A project needs no repository: do not ask for one;
- the tasks of each project, written as the workflow asks, without the ones Hopla already has: search for them before you show the list. Everything else the user names is a task: IN_PROGRESS when the work has started, or WAITING when it now waits for something from outside, with the day, the other tasks or the activity of its pull requests or its Jira tickets it waits for when there are some;
- the active tasks that Hopla already has without a project and that belong to one of these projects, to assign to it.

In the same message, offer to complete the list from their repositories, GitHub or Jira, naming only what you can read. If they want it, read only the sources they choose. Once the Jira and GitHub integrations of Hopla are enabled, its Tasks page suggests the Jira tickets assigned to the user and the reviews asked of them, but not their own pull requests. The settings of each integration can disable what it suggests, which is enabled by default.

- Look for the work that has started (open pull requests, recent branches whose work is not merged, as Git still lists a branch merged by a squash) and for the reviews asked of them. Leave out the assigned tickets that have not started, but tell the user how many there are and that Hopla suggests the Jira ones once its integration is enabled, unless they disabled these suggestions.
- Make one task of the ticket, the branch and the pull requests of one piece of work.
- When you find more than the user can check at a glance, tell how many you found in each source and ask which ones to keep, instead of listing them all. Tell them which of the others Hopla suggests.
- Show only what this adds to the list or changes in it, with the working directories of the projects that have a repository.

Once they agree to the list, create the projects, add their working directories, assign the existing tasks to them, and create the new tasks with their links, so that Hopla does not suggest the same pages. Then tell the user what you created, and which integrations to enable in the settings of Hopla for the tools they use: a task that waits for the activity of its pull requests or its Jira tickets is told nothing until the GitHub or the Jira one is enabled.`;
