---
paths:
  - "packages/client/src/components/layout/app-sidebar.tsx"
  - "packages/client/src/components/layout/nav-*.tsx"
  - "packages/client/src/components/search.tsx"
  - "packages/client/src/lib/active-tasks.ts"
  - "packages/client/src/components/task/new-task-dialog.tsx"
---

# Sidebar and search

- Read no task for the sidebar: a project and a tag show the number of their active tasks, which `/api/projects` and `/api/tags` tell.
- Below 768 px, close the sidebar before opening a dialog from it, except to confirm a deletion, after which the user goes back to the list.
- Fetch the active tasks alone in the search (`["tasks", { archived: false }]`), without a filter of statuses or a sorting: the search ranks the tasks that match a query itself, and lists them in the default order of the backend, the most recently modified first, until one is typed. An archived task is listed only for a query that is its reference (`#22`, `Hopla#22`), its id alone or the number of a pull request it links to, which read it from the backend.
