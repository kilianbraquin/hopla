---
paths:
  - "packages/client/src/components/**/*dialog*.tsx"
  - "packages/client/src/components/{more-actions-menu,search}.tsx"
  - "packages/client/src/components/inbox/inbox-task-suggestions.tsx"
  - "packages/client/src/components/settings/settings-jira-connection.tsx"
  - "packages/client/src/components/task/task-{actions-menu,backlog-toggle,picker}.tsx"
  - "packages/client/src/lib/foreground-dialog.tsx"
  - "packages/client/src/lib/dialog-focus.ts"
---

# Dialogs

- The dialog of the selected task, which the address holds, is a background dialog. Every other one is a foreground dialog. A menu, a popover and the sidebar of a small screen are neither.
- Never look for a dialog in the DOM to tell whether another one can open or a hotkey applies: it tells that one is open, not which. A hotkey of a page reads `useIsAnyDialogOpen`, and one of a background dialog `useIsForegroundDialogOpen`, or it would act behind the dialog that is open over it.
- Give the content of every dialog `onCloseAutoFocus={restoreFocus}` (`src/lib/dialog-focus.ts`): without a trigger, Radix leaves the focus on the body when a dialog closes, which no check tells.
