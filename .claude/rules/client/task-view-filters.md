---
paths:
  - "packages/client/src/components/task/task-filter-{menu,chips}.tsx"
  - "packages/client/src/components/task/task-{backlog-toggle,search-field}.tsx"
  - "packages/client/src/components/task/task-list-menu.tsx"
  - "packages/client/src/lib/view-filters.tsx"
---

# View filters of a task list

- Hold the view filters in the address of their view (`?status=`, `?project=`, `?tag=` and `?query=`, read and written by `src/lib/view-filters.tsx`), not in a setting, and let the backend apply them.
- Replace the entry of the history when they change, so that the Back button of the browser leaves the view, and keep them when a task is selected.
- Ignore a value of the address that the view does not offer, and statuses that it cannot show together, so that no view filter applies without showing.
