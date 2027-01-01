---
paths:
  - "packages/backend/src/actions/{settings,task-suggestions}.ts"
  - "packages/backend/src/api/inbox-routes.ts"
  - "packages/backend/src/integrations/*/synchronized-integration.ts"
  - "packages/backend/tests/actions/task-suggestions.test.ts"
  - "packages/backend/tests/api/inbox.test.ts"
---

# Inbox: task suggestions

- Keep whether a suggestion is ignored and whether it is seen when `replaceTaskSuggestions` makes it again, and delete one that is no longer made, so that it is listed again, and as not seen, if it comes back.
- Leave out of `listTaskSuggestions` the suggestions a task has a link to, archived or not, whatever the address that link names the page by (`canonicalAddressOf` in `links/addresses.ts`).
- Leave out what a disabled integration stored without deleting it: its suggestions are listed again once it is enabled.
- Leave out of `listTaskSuggestions` the suggestions of a kind that `enabledTaskSuggestionKinds` does not list for their integration, without deleting them, and keep synchronizing them: once the kind is enabled again, they are listed at once, and the ignored ones stay ignored.
- Store the kind of a task suggestion before an integration makes a second one: `listTaskSuggestions` takes every suggestion of an integration for its only kind, so disabling one of two kinds would hide nothing, and no check would fail.
