---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-content.tsx"
  - "packages/client/src/components/task/task-*-{link-row,activity}.tsx"
  - "packages/client/src/components/{integration-links,*-integration-link}.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,jira-issues,github-pull-requests,link-events,*-link-events}.ts"
  - "packages/client/src/lib/{synchronized-integrations,*-synchronized-integration}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- List a new synchronized integration in both registries: `src/lib/synchronized-integrations.ts` holds what is told of its task suggestions, and `src/components/integration-links.tsx` the components that show its links and what happened on them.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Show no tooltip of a link while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it in the dialog of a task, and take the colour of a status of Jira from its category (`JIRA_STATUS_CATEGORY_CLASS_NAMES`), as each project of Jira names its own statuses.
