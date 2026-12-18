---
paths:
  - "packages/client/src/components/working-directory-actions.tsx"
  - "packages/client/src/components/task/task-working-directory-actions.tsx"
  - "packages/client/src/components/task/task-session*.tsx"
  - "packages/client/src/components/task/task-actor.tsx"
  - "packages/client/src/components/task/task-context-menu.tsx"
  - "packages/client/src/lib/{claude-session,claude-code-session-info,new-session-prompt,working-directories}.ts"
---

# Sessions of Claude Code

- Open a session with a `claude://code/new` link and resume one with a `claude://resume?session=<id>` link: the Claude desktop app handles both, and the backend takes no part in it.
- Read the working directories of a project from the settings, in its own order (`useProjectWorkingDirectories`), and name each with `useWorkingDirectoryName`: its repository when it is one of the machine, the name of its folder otherwise.
- Read the sessions of a task once their menu opens: the summary of a task does not hold them, and each read of the title of a session opens its file on the machine of the backend.
- List only the sessions that can be resumed, the ones of Claude Code, from the items the menu of the header and the context menu share (`ClaudeCodeSessionMenuItems`).
