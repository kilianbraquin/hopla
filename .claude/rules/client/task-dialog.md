---
paths:
  - "packages/client/src/components/task/task-dialog*.tsx"
  - "packages/client/src/components/task/task-{content,reference-copy-button}.tsx"
  - "packages/client/src/components/task/task-list.tsx"
  - "packages/client/src/pages/inbox-page.tsx"
  - "packages/client/src/lib/selected-task.ts"
  - "packages/client/src/lib/inbox.ts"
  - "packages/client/src/pages/task-redirect.tsx"
---

# Dialog of the selected task

- Name the selected task in the address (`?task=`, read and written by `src/lib/selected-task.ts`), so that the Back button of the browser closes the dialog and a reload keeps it open.
- Keep `/tasks/<id>` an address that names a task (`TaskRedirect`): a reference to the task in a description and the instructions of the MCP server give it.
- Keep the dialog one height, whatever its task holds, so that it does not move while its task loads or grows.
- Add what a task shows to both bodies, `TwoColumnTaskBody` from 1024px and `TaskBody` under it: they are not laid out from the same elements, and a body rendered again when the screen crosses that width loses what was being typed in it.
- Give the dialog the tasks in the order of the rows it opens from (`ViewTasks`, or the signaled tasks of the inbox): its navigation follows that order.
- Keep the order the rows had when the dialog opened until it closes: a task that leaves the rows, or that a change sorts again, stays selectable at its place, so that handling a task then going to the next one follows the list.
- Replace the entry of the history when the navigation selects a task, so that the Back button of the browser still closes the dialog.
- Let Escape give a field its saved value back before it closes the dialog.
- Mark the signals of a task as seen once the dialog shows the task, without a button or a toast: opening a task is reading its signals.
- Mark as seen a signal that comes while the dialog shows its task too, and show it with the others: the dialog is where the signals of its task are read, however long it stays open.
- Keep showing the signals the dialog marked as seen until it closes or selects another task: the inbox stops listing a signal once it is seen, while the user is still reading it.
