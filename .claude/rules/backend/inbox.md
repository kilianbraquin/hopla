---
paths:
  - "packages/backend/src/actions/{link-observations,task-suggestions}.ts"
  - "packages/backend/src/api/inbox-routes.ts"
  - "packages/backend/tests/actions/{link-observations,task-suggestions}.test.ts"
  - "packages/backend/tests/api/inbox.test.ts"
---

# Inbox: observations, signals and task suggestions

- Record a link observed for the first time as seen, so that a link just added signals nothing.
- Record as seen a new value that tells nothing the user has not seen (`isWorthSignaling`): a status always tells something, comments only a comment written after the one last seen, and checks only once they pass or fail, so that a deleted comment, one the user answered, or checks that start again after a push signal nothing.
- Keep whether a suggestion is ignored when `replaceTaskSuggestions` makes it again, and delete one that is no longer made, so that it is listed again if it comes back.
- Leave out of `listTaskSuggestions` the suggestions a task has a link to, archived or not, whatever the address that link names the page by (`canonicalAddressOf` in `links/addresses.ts`).
- Leave out what a disabled integration stored without deleting it: its signals and its suggestions are listed again once it is enabled.
- Leave out of `listSignaledTasks` the signals of a kind that `enabledSignalKinds` does not list for their integration, without marking them as seen: once the kind is enabled again, they are listed as they were, comments the user has not answered included.
