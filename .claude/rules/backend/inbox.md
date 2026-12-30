---
paths:
  - "packages/backend/src/actions/{link-observations,settings,task-suggestions}.ts"
  - "packages/backend/src/api/{github,inbox,jira}-routes.ts"
  - "packages/backend/src/integrations/*/synchronized-integration.ts"
  - "packages/backend/tests/actions/{link-observations,task-suggestions}.test.ts"
  - "packages/backend/tests/api/{github,inbox,jira}.test.ts"
---

# Inbox: observations, signals and task suggestions

- Record a link observed for the first time as seen, so that a link just added signals nothing.
- Record as seen a status or comments that tell nothing the user has not seen (`seenValueToStore`): a status always tells something, and comments only a comment written after the one last seen, so that a deleted comment or one the user answered signals nothing.
- Signal the checks of a pull request only once they finished, and never record running or none in place of a result last seen, which the next result is compared with: whether a synchronization reads the checks while they run depends on when it runs, which would signal one push and not the next. Record the first result of a link as seen.
- Record the status and the checks that a route reads with the page of a link as observations of every link to that page (`recordLinkObservationsOfPage`), the ones of archived tasks included: a status the user sees before it is observed is signaled as new by the next synchronization, and nothing else brings what is shown of an archived task up to date.
- Move the modification date of the active task of an observation that becomes a signal of an enabled kind (`moveTaskModificationDate`), without recording a change: its task goes up the lists sorted by that date, and the synchronization is not an actor.
- Keep whether a suggestion is ignored and whether it is seen when `replaceTaskSuggestions` makes it again, and delete one that is no longer made, so that it is listed again, and as not seen, if it comes back.
- Leave out of `listTaskSuggestions` the suggestions a task has a link to, archived or not, whatever the address that link names the page by (`canonicalAddressOf` in `links/addresses.ts`).
- Leave out what a disabled integration stored without deleting it: its signals and its suggestions are listed again once it is enabled.
- Leave out of `listTaskSuggestions` the suggestions of a kind that `enabledTaskSuggestionKinds` does not list for their integration, without deleting them, and keep synchronizing them: once the kind is enabled again, they are listed at once, and the ignored ones stay ignored.
- Store the kind of a task suggestion before an integration makes a second one: `listTaskSuggestions` takes every suggestion of an integration for its only kind, so disabling one of two kinds would hide nothing, and no check would fail.
- Leave out of `listSignaledTasks` the signals of a kind that `enabledSignalKinds` does not list for their integration, without marking them as seen: once the kind is enabled again, they are listed as they were, comments the user has not answered included.
