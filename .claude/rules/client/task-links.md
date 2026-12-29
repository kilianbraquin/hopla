---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-content.tsx"
  - "packages/client/src/components/task/task-signals.tsx"
  - "packages/client/src/components/task/task-*-link-row.tsx"
  - "packages/client/src/components/{read-links,*-read-link}.tsx"
  - "packages/client/src/components/inbox/inbox-jira-issue-details.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,link-statuses,jira-issues,github-pull-requests,signals}.ts"
  - "packages/client/src/lib/{synchronized-integrations,*-synchronized-integration}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- List a new synchronized integration in both registries: `src/lib/synchronized-integrations.ts` holds what is told of it (its statuses, its signals, its task suggestions), and `src/components/read-links.tsx` the components that show its links.
- Keep these two registries apart: the rows read the statuses, and a single registry would import itself.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Show no tooltip of a link while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it in the dialog of a task and in the one of the task suggestions, and take the colour and the icon of a status of Jira from its category (`JIRA_STATUS_CATEGORY_CLASS_NAMES`, `JIRA_STATUS_CATEGORY_ICONS`), as each project of Jira names its own statuses.
- Take the signals of the links from their dialog, never from `GET /api/inbox`: it stops listing a signal once it is seen.
- Show in the dialog of a task the observed status and checks of a link (`linkStatuses`, `linkChecks`), and the ones read with its page only until they are observed: the signals come from the observations, and the page, which is not polled, can be older than them.
- Show only the status and the checks that have a signal once the page of a link is gone or refused: the observations of such a page stay as they were, and can no longer hold.
- Keep the observed status and checks of a link whose page was not read, as when its service is out of reach: nothing tells against them.
- Show the checks of a pull request, merged and closed ones included, whether or not they are new and whatever `enabledSignalKinds` lists, as its status: they are a state of the pull request, which the user reads again after their signal is seen.
