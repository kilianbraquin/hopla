---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-signal-dot.tsx"
  - "packages/client/src/components/task/task-{jira-issue,github-pull-request}-card.tsx"
  - "packages/client/src/components/inbox/inbox-signal-badge.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,link-statuses,jira-issues,github-pull-requests}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Give a link its tooltip or its card through `LinkPreview`, which a badge of the inbox shares, and show neither while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it, in its row as in its card, and a status of Jira the icon of its category (`JIRA_STATUS_CATEGORY_ICONS`), as each project of Jira names its own statuses.
- Give a badge of the inbox the logo of its service, not the colour of its status: nothing else in the inbox tells which link a signal comes from.
- Read the signals of a task from the inbox (`useSignaledTask` in `src/lib/inbox.ts`), so that the dialog shows them whatever view selected the task, and mark it as seen with `useMarkTasksSeen`, which shares its toast with the inbox.
