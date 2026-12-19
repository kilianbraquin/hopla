---
paths:
  - "packages/client/src/components/task/task-{list,list-menu,rows,project-groups,sorting-menu}.tsx"
  - "packages/client/src/pages/{tasks,archive,project,tag}-page.tsx"
  - "packages/client/src/lib/{tasks-page,archive-page}.tsx"
  - "packages/client/src/lib/task-display.ts"
---

# Task list

- Keep a line of a title 20px tall and a row of one line 32px, so that the status icons fall on whole pixels.
- Keep in each group the order its tasks are fetched in: the backend sorts them.
- Mark a signaled task with the signal dot and a medium title, not with the badges of the inbox: a row tells that its task has signals, and the inbox and the dialog tell which ones.
- Keep the title of a signaled task medium, not semibold like a signaled link of the dialog: a semibold title is wider and wraps sooner on a narrow screen, and its row would change height once the task is seen.
