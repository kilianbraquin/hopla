---
paths:
  - "packages/client/src/components/layout/app-sidebar.tsx"
  - "packages/client/src/components/layout/nav-*.tsx"
  - "packages/client/src/components/search.tsx"
  - "packages/client/src/components/task/new-task-dialog.tsx"
---

# Sidebar and search

- Read no task for the sidebar: a project and a tag show the number of their active tasks, which `/api/projects` and `/api/tags` tell.
- Close the sidebar before opening a dialog from it below 768 px.
- Fetch the active tasks alone in the search (`["tasks", { archived: false }]`), without the statuses nor the sorting of a task list: the search ranks them itself. An archived task is listed only for a query that is its reference (`#22`, `Hopla#22`), its id alone or the number of a pull request it links to, which read it from the backend.
