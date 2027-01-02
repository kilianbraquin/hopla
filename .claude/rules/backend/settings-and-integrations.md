---
paths:
  - "packages/backend/src/actions/{settings,integration-connections,jira-connection}.ts"
  - "packages/backend/src/api/enabled-integration.ts"
  - "packages/backend/src/api/{claude-code,github,jira,settings}-routes.ts"
  - "packages/backend/src/integrations/{repository-source,synchronized-integration}.ts"
  - "packages/backend/src/integrations/*/{repository-source,synchronized-integration}.ts"
  - "packages/backend/tests/{actions,api}/settings.test.ts"
---

# Settings and integrations

- Give a new setting its type in `settingsSchema` of `actions/settings.ts` and the value it has until it is changed in `DEFAULT_SETTINGS`: it needs no migration.
- An integration added to the `enabledTaskSuggestionKinds`, `enabledLinkActivity` or `isBotActivityEnabled` setting, or a view added to `taskDisplays`, needs its value in `DEFAULT_SETTINGS`, without a migration: `storedSettingsSchema` completes a value stored without it.
- A key added to another setting that is an object, or inside the display of a view, needs the same completion in `storedSettingsSchema`: the stored value replaces the whole default, and the settings could not be read by a user who had changed it.
- A setting that is removed needs a migration that deletes its stored value: the schema refuses an unknown setting, and no setting could be read by a user who had changed it.
- An integration or a view that is removed needs a migration that deletes what is stored of it, in the settings (`enabledIntegrations`, `enabledTaskSuggestionKinds`, `enabledLinkActivity`, `isBotActivityEnabled`, `taskDisplays`) and, for an integration, in its connection and its task suggestions: the schemas refuse an unknown integration or view, and no setting could be read by a user who had changed them.
- A setting has no foreign key: `updateSettings` refuses what a setting keeps of a project that does not exist, and `deleteProject` removes what it keeps of its project (`removeProjectWorkingDirectories`).
- Each integration has its router (`api/claude-code-routes.ts`, `api/jira-routes.ts`, `api/github-routes.ts`), which serves its routes under `/api/integrations/<id>` and refuses them with a 409 while the integration is disabled (`requireEnabledIntegration` in `api/enabled-integration.ts`).
