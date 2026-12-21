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
- Keep the opened project and the opened integration in the address (`/settings/projects/<id>`, `/settings/integrations/<id>`), not in a state of the tab: the links of the other pages open the settings on the project or the integration they are about (`projectSettingsUrl`, `integrationSettingsUrl`), and would land on the list.
