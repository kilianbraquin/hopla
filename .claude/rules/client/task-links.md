---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-{read-link-card,other-links}.tsx"
  - "packages/client/src/components/task/task-{signals,signal-dot}.tsx"
  - "packages/client/src/components/task/task-{jira-issue,github-pull-request}-{card,link-card}.tsx"
  - "packages/client/src/components/{read-links,jira-issue-read-link,github-pull-request-read-link}.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,link-statuses,jira-issues,github-pull-requests,signals}.ts"
  - "packages/client/src/lib/{synchronized-integrations,jira-synchronized-integration,github-synchronized-integration}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- List a new synchronized integration in both registries: `src/lib/synchronized-integrations.ts` holds what is told of it (its statuses, its signals, its task suggestions), and `src/components/read-links.tsx` the components that show its links. Keep them apart: the cards read the statuses, and a single registry would import itself.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Give a link its tooltip or its hover card through `LinkPreview`, and show neither while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it, in its card as in its hover card, and a status of Jira the icon of its category (`JIRA_STATUS_CATEGORY_ICONS`), as each project of Jira names its own statuses.
- Take the signals of the links from their dialog, never from `GET /api/inbox`: it stops listing a signal once it is seen.
- Show in the dialog of a task the observed status of a Jira issue or a pull request (`linkStatuses`), in its card as in its hover card, the one read with its page only for a link not observed yet, and only its signals once its page cannot be read: the signals come from the observations, the page is not polled and its status can be older than the observed one, and the observation of a page that cannot be read stays as it was.
- Show in the badge of the status of a link the name of that status alone (`describeLinkStatus`), even when it has a signal, never the phrase of its row in a task list (`describeSignal`): the badge tells the state of the link, and the dot of the card that it is new.
- Tell the signals of a link at the bottom of its card (`TaskSignals`), except the one of its status, which its badge already names: a status next to its signal tells it twice, and a line of their own keeps what is new apart from the state of the link.
