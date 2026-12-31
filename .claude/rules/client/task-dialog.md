---
paths:
  - "packages/client/src/components/task/task-dialog*.tsx"
  - "packages/client/src/components/task/task-{content,rows,subtasks,reference-copy-button}.tsx"
  - "packages/client/src/components/task/{task-list,task-actions-menu,task-delete-dialog,new-task-dialog}.tsx"
  - "packages/client/src/components/layout/page.tsx"
  - "packages/client/src/components/{markdown,search}.tsx"
  - "packages/client/src/pages/settings-page.tsx"
  - "packages/client/src/lib/{selected-task,task-deletion,task-reference}.ts"
  - "packages/client/src/lib/inbox.ts"
  - "packages/client/src/pages/task-redirect.tsx"
---

# Dialog of the selected task

- Name the selected task in the address (`?task=`, read and written by `src/lib/selected-task.ts`), so that the Back button of the browser closes the dialog and a reload keeps it open.
- Keep `/tasks/<id>` an address that names a task (`TaskRedirect`): a reference to the task in a description and the instructions of the MCP server give it.
- Lay out the body of a task (`TaskBody`) from the same elements at every width, with or without subtasks, its columns placed by a container query of the dialog: a body rendered again when the dialog crosses the width of two columns, or when the task gets its first subtask, loses what was being typed in it.
- Give the dialog the tasks in the order of the rows it opens from (`ViewTasks`): its navigation follows that order, for a subtask with a row of its own too when it is opened from that row, from the search or from a link, as going through its siblings would leave the list without a way back to its place.
- Let the navigation go through the subtasks of a parent task, the archived ones and the ones with a row of their own included, from a subtask opened in the dialog of its parent task or without a row, on a page without a list too, so that a group of tasks is handled from one subtask to the next without going back to its parent task.
- Keep the order the rows had when the dialog opened until it closes, and the one of the subtasks while the selected task is one of them: a task that leaves the rows, or that a change sorts again, stays selectable at its place unless it is deleted, so that handling a task then going to the next one follows the list.
- Replace the entry of the history when the navigation selects a task, so that the Back button of the browser still closes the dialog, or goes back to the parent task that a subtask was opened from, whose rows add an entry.
- Let Escape give a field its saved value back before it closes the dialog.
- Mark the signals of a task as seen once the dialog shows the task, without a button or a toast: opening a task is reading its signals.
- Mark as seen a signal that comes while the dialog shows its task too, and show it with the others: the dialog is where the signals of its task are read, however long it stays open.
- Keep showing the signals the dialog marked as seen until it closes or selects another task: `GET /api/inbox` stops listing a signal once it is seen, while the user is still reading it.
