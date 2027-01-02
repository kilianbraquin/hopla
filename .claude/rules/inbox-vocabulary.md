---
paths:
  - "packages/backend/src/actions/{settings,task-suggestions,link-events}.ts"
  - "packages/backend/src/database/schema.ts"
  - "packages/backend/src/api/inbox-routes.ts"
  - "packages/backend/src/synchronization/**"
  - "packages/backend/src/integrations/synchronized-integration.ts"
  - "packages/backend/src/integrations/*/synchronized-integration.ts"
  - "packages/backend/tests/actions/task-suggestions.test.ts"
  - "packages/backend/tests/api/inbox.test.ts"
  - "packages/backend/tests/synchronizer.test.ts"
  - "packages/client/src/components/inbox/**"
  - "packages/client/src/components/{integration-links,*-integration-link}.tsx"
  - "packages/client/src/components/settings/settings-task-suggestion-kinds.tsx"
  - "packages/client/src/lib/{inbox*,synchronization,link-events}.ts"
  - "packages/client/src/lib/{synchronized-integrations,*-synchronized-integration}.ts"
  - "packages/client/src/pages/tasks-page.tsx"
---

# Vocabulary of the inbox

These words complete the Vocabulary of the root `CLAUDE.md`: a new name reuses them, in the backend and in the client.

- Task suggestion, ignored, seen: a task suggestion is a page an integration found that could become a task, named by its URL (a Jira issue assigned to the user, a pull request to review). It is listed, if `enabledTaskSuggestionKinds` lists its kind, until a task links to that page or the user ignores it, and seen once shown to them.
- Seen, of a link event: a link event is seen once the user marks it as such, not once shown to them as a task suggestion is, since neither its task nor its page being opened tells that it was handled.
- Inbox, synchronization: the inbox is what the integrations tell (`GET /api/inbox`): the task suggestions, which the Tasks page lists, and what came of the last synchronization. A synchronization reads Jira and GitHub again, and records what it reads as task suggestions and as link events.
