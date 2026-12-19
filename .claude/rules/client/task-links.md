---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-{jira-issue,github-pull-request}-card.tsx"
  - "packages/client/src/components/inbox/inbox-signal-badge.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,link-statuses,jira-issues,github-pull-requests}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Give a link its tooltip or its card through `LinkPreview`, which a badge of the inbox shares, and show neither while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it, on the icon of its badge in its row and on its text in its card, and a status of Jira the icon of its category (`JIRA_STATUS_CATEGORY_ICONS`), as each project of Jira names its own statuses.
- Show the status and the signals of a link as badges on a line of their own under its summary, whether the link is signaled or not: a new kind of signal has its place there, where a badge next to the label takes the room of the label.
- Give the badge of a status the same background and the same text whether it is signaled or not: the dot after the label of a signaled link is enough to tell that it has something new, and a status without a background or with a muted text reads as odd next to the badges of the signals.
- Read the signals of a task from the inbox (`useSignaledTask` in `src/lib/inbox.ts`), so that the dialog shows them whatever view selected the task, and mark it as seen with `useMarkTasksSeen`, which shares its toast with the inbox.
