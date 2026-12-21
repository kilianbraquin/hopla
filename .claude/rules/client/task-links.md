---
paths:
  - "packages/client/src/components/task/task-link*.tsx"
  - "packages/client/src/components/task/task-{read,other}-links.tsx"
  - "packages/client/src/components/task/task-{signals,signal-dot}.tsx"
  - "packages/client/src/components/task/task-{jira-issue,github-pull-request}-card.tsx"
  - "packages/client/src/lib/{links,link-pages,link-services,link-statuses,jira-issues,github-pull-requests,signals}.ts"
---

# Links of a task

- Tell what an address says of its page in `recognizeLink` (`src/lib/links.ts`), without asking its service, and read a Jira issue or a pull request from `@hopla/backend/link-addresses`, never again in the client.
- Load a favicon from the site itself (`LinkFavicon`): the backend returns its address without fetching it.
- Give a link its tooltip or its hover card through `LinkPreview`, and show neither while a field of the links is open: it would open over the field.
- Give a status the colour its service gives it, in its card as in its hover card, and a status of Jira the icon of its category (`JIRA_STATUS_CATEGORY_ICONS`), as each project of Jira names its own statuses.
- Take the signals of the links from their dialog, never from `GET /api/inbox`: it stops listing a signal once it is seen.
- Show in the dialog of a task the status of a Jira issue or a pull request that the synchronization observed (`linkStatuses`), in its card as in its hover card, the one read with its page only for a link not observed yet, and only its signals once its page cannot be read: the signals come from the observations, a status read ahead of them is signaled again by the next synchronization, and the observation of a page that cannot be read stays as it was.
- Tell a status signal in the badge of the status of its link, with the phrase of its row in a task list (`describeSignal`) and the icon of that status, and the other signals in the drawer under the card: a status next to its signal tells it twice, the drawer keeps what is new apart from the state of the link, and the link already shows the logo of its service.
- Put the links whose status is final last, from the observed status alone, never from the one read with their page: a card would move while the pages load. An archived task has no observed status and keeps the alphabetical order.
