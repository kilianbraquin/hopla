---
paths:
  - "packages/client/src/components/settings/**"
  - "packages/client/src/components/task/task-sorting-menu.tsx"
  - "packages/client/src/components/{working-directories-dialog,working-directory-picker}.tsx"
  - "packages/client/src/pages/settings-page.tsx"
  - "packages/client/src/lib/settings*"
  - "packages/client/src/lib/{machine-repositories,jira-connection,github-connection}.ts"
---

# Settings

- Save a change of the working directories at once, and send the ones of the changed project alone: the backend keeps the ones of the other projects, which an agent may have changed since the page read them.
- Keep the settings polled: an agent changes the working directories too, and a page that holds old ones of a project erases its change to that project with the next save.
- Change the sorting of a view through the same setting from the settings and from the sorting menu of its task list.
- Show the connection to GitHub without a form: GitHub is connected from `gh`, not from the client.
- Show the message of a failed read of the connection to Jira or to GitHub in place of its summary, even when it was read before, and keep the buttons and the dialog around it: these queries do not poll, so no toast tells the failure, and the last connection read would pass for the current one.
- Keep the opened project and the opened integration in the address (`/settings/projects/<id>`, `/settings/integrations/<id>`), not in a state of the tab: the links of the other pages open the settings on the project or the integration they are about (`projectSettingsUrl`, `integrationSettingsUrl`), and would land on the list.
