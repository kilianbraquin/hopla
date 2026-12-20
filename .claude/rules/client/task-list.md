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
- Tell each signal of a task under its title, as an icon and a phrase that tells what is new (`PR approved`), without the reference of its link: a row tells what changed without the task or the inbox being opened, and a reference tells the user nothing.
- Give a status signal of Jira the logo of Jira, not the icon of its category as a link of the dialog has: the circle of a category reads as the status of a task next to the one of the row, and the phrase already names the status.
- Show nothing of a link whose signals are seen: the state of every link on every row is noise, and a row tells only what is new.
- Keep the title of a signaled task medium, not semibold like a signaled link of the dialog: a semibold title is wider and wraps sooner on a narrow screen.
