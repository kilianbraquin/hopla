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
- Keep the unfolded integration card in the address (`/settings/integrations/<id>`), not in a state of the page: the links of the other pages open the settings on the card they are about (`integrationSettingsUrl`), and would land on a folded list.
