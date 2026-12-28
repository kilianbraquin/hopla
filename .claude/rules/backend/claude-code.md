---
paths:
  - "packages/backend/src/integrations/claude-code/**"
  - "packages/backend/src/integrations/repository-source.ts"
  - "packages/backend/src/repositories/**"
  - "packages/backend/src/api/{claude-code,repository}-routes.ts"
  - "packages/backend/src/actions/settings.ts"
  - "packages/backend/src/mcp/{project,working-directory}-tools.ts"
  - "packages/backend/tests/integrations/claude-code/**"
  - "packages/backend/tests/repositories/**"
  - "packages/backend/tests/api/{claude-code,repositories}.test.ts"
  - "packages/backend/tests/actions/settings.test.ts"
---

# Claude Code: working directories and repositories

- Keep the working directories in the `workingDirectoriesByProjectId` setting, not in a table, and off the projects: a path depends on the machine, not on the project. Neither the project of a task nor a project of the API carries them, and the client reads them from the settings.
- Change the working directories from the MCP server with the tools that add and remove one, not with a field of `updateProject` that replaces the list: an agent that sends the one it adds would erase the others.
- Give the working directories to the agents in the `listProjects` tool, not in the action of the same name, which the API shares.
- List a new repository source in `REPOSITORY_SOURCES` (`repositories/repository-sources.ts`), from `integrations/<id>/repository-source.ts`: an integration that is not listed there offers no repository.
- Read `githubRepoPaths` and `projects` of `~/.claude.json` with a schema, and let the route answer 500 once it no longer matches: it is a state Claude Code keeps for itself and documents nowhere, which may change shape.
