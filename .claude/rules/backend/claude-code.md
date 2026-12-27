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

- Keep the working directories in the `workingDirectoriesByProjectId` setting, not in a table, and off the projects: neither a project nor the project of a task carries them, the client reads them from the settings, and the MCP server changes them with tools of their own, not with a field of `createProject` or `updateProject`. Its `listProjects` tool alone adds them to the projects it returns.
- List a new repository source in `REPOSITORY_SOURCES` (`repositories/repository-sources.ts`), from `integrations/<id>/repository-source.ts`: an integration that is not listed there offers no repository.
- Read `githubRepoPaths` of `~/.claude.json` with a schema, and let the route answer 500 once it no longer matches: it is a state Claude Code keeps for itself and documents nowhere, which may change shape.
