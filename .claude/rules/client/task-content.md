---
paths:
  - "packages/client/src/components/task/task-{content,title,description,subtasks,tags,section}.tsx"
  - "packages/client/src/components/task/task-property-*.tsx"
  - "packages/client/src/components/task/task-{status,project,tag}-*.tsx"
  - "packages/client/src/components/{editable-title,wrapping-text-field}.tsx"
---

# Content of a task

- Edit a title with `EditableTitle` in `components/editable-title.tsx`, and hold a text without a line break in `WrappingTextField`, which the field that adds a subtask and the one of the address of a link share.
- Neither check nor drag a subtask while it is renamed.
