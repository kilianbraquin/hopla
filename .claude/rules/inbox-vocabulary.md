---
paths:
  - "packages/backend/src/actions/{link-observations,settings,task-suggestions}.ts"
  - "packages/backend/src/database/schema.ts"
  - "packages/backend/src/api/{github,inbox,jira}-routes.ts"
  - "packages/backend/src/synchronization/**"
  - "packages/backend/src/integrations/{link-comments-schema,link-observation-schemas,synchronized-integration}.ts"
  - "packages/backend/src/integrations/*/{link-observation-schemas,synchronized-integration}.ts"
  - "packages/backend/src/integrations/*/*-observations.ts"
  - "packages/backend/tests/actions/{link-observations,task-suggestions}.test.ts"
  - "packages/backend/tests/api/inbox.test.ts"
  - "packages/backend/tests/integrations/*/*-observations.test.ts"
  - "packages/backend/tests/synchronizer.test.ts"
  - "packages/client/src/components/inbox/**"
  - "packages/client/src/components/{read-links,*-read-link}.tsx"
  - "packages/client/src/components/settings/settings-{signal,task-suggestion}-kinds.tsx"
  - "packages/client/src/components/task/task-{signals,read-link-row,rows}.tsx"
  - "packages/client/src/lib/{inbox*,signals,link-statuses,synchronization}.ts"
  - "packages/client/src/lib/{synchronized-integrations,*-synchronized-integration}.ts"
  - "packages/client/src/pages/tasks-page.tsx"
---

# Vocabulary of the inbox

These words complete the Vocabulary of the root `CLAUDE.md`: a new name reuses them, in the backend and in the client.

- Observation: what an integration last read of a link of a task, one per kind (`LINK_OBSERVATION_KINDS` in the backend: its status, its comments and, for a pull request, its checks), kept with the value the user last saw. A comment of someone else is unanswered until the user comments after it on the same page. The checks are those of the last commit: finished (passing or failing), running or none.
- Signal, seen: a signal is an observation whose value is not the seen one (for checks, once finished). It has its observation's kind, which `enabledSignalKinds` enables per integration. A task is signaled once one of its links has a signal, and marking the task as seen gives its signals their value as the seen one.
- Task suggestion, ignored, seen: a task suggestion is a page an integration found that could become a task, named by its URL (a Jira issue assigned to the user, a pull request to review). It is listed, if `enabledTaskSuggestionKinds` lists its kind, until a task links to that page or the user ignores it, and seen once shown to them.
- Inbox, synchronization: the inbox is what the integrations tell (`GET /api/inbox`): the task suggestions, which the Tasks page lists, and the signaled tasks, which the rows of the views read and the dialog of a task marks as seen. A synchronization reads Jira and GitHub again, and records what it reads as observations and task suggestions.
