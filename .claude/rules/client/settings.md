---
paths:
  - "packages/client/src/components/settings/**"
  - "packages/client/src/components/task/task-sorting-menu.tsx"
  - "packages/client/src/pages/settings-page.tsx"
  - "packages/client/src/lib/settings*"
  - "packages/client/src/lib/{machine-repositories,jira-connection,github-connection}.ts"
---

# Settings

- Save a change of the working directories at once, the whole setting each time.
- Change the sorting of a view through the same setting from the settings and from the sorting menu of its task list.
- Show the connection to GitHub without a form: GitHub is connected from `gh`, not from the client.
- Name the unfolded integration card by the address (`/settings/integrations/<id>`), not by a state of the page: one address unfolds one card at most, and a link from another page opens the settings on the card it is about.
- Link to the section of the settings a link is about (`SETTINGS_INTEGRATIONS_URL`, `integrationSettingsUrl`), not to `/settings`, which opens the General section.
