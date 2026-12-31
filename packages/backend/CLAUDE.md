# Hopla backend

What only one feature of the backend needs is a rule of `.claude/rules/backend`: the MCP server, the projects and the tags, Jira, GitHub, Claude Code, the synchronization, the inbox, the pages of the links and their addresses.

## Structure

- Every read and write of the database goes through `packages/backend/src/actions`. The MCP tools and the API only call actions.
- The actions that only read are grouped by what they read: `task-queries.ts` (a task and the list of tasks) and `search-queries.ts`. `selectTaskSummaries` in `task-summaries.ts` builds the summary of a task, which reading, listing and finding a task share.
- The API has one router per resource in `packages/backend/src/api` (`task-routes.ts`, `link-routes.ts`, and so on). A route lives with the resource of the action it calls: putting a task in a project is a route of the projects. `routes.ts` mounts them all: a router that is not mounted there is not served, and the client does not get its types.
- The MCP server has one module of tools per resource in `packages/backend/src/mcp` (`task-tools.ts`, `link-tools.ts`, and so on), each tool defined with `defineTool` of `define-tool.ts`. `registerTools` in `tools.ts` registers them all: a module it does not list is not served.
- What reaches something else than the database is not an action, and has its own folder of `src`: an integration (`integrations/<id>`), the keychain, the pages of the links (`link-pages`), the repositories of the machine and the releases of Hopla (`releases`). The synchronization is neither an action nor an integration: it calls the reads of the integrations, then the actions that record what they read.

## Actions

- Actions are named verb + Object in camelCase, the object being the entity touched (Task, TaskDescription, ParentTask, Link, Project, Tag, ActorId, TaskActor, Settings, WorkingDirectory, IntegrationConnection, JiraConnection, LinkObservation, TaskSuggestion).
- An action takes the database and a single input object, validated by an exported Zod schema. The MCP tools reuse these schemas as they are, but for `listTasks`, whose tool gives `limit` a default, adds `withDescription` and leaves out `groupedByParentTask`.
- `listTasks` narrows, sorts and limits the tasks itself: the client applies none of it to the tasks of a task list, and only its search over the active tasks does. A filter named `anyOf…` keeps the tasks that have one of several values, where the others take a single value, and a task must match every filter given, but for the parent task of a subtask that does with `groupedByParentTask`.
- Every write runs in a transaction and records the change of its task (`recordTaskChange` in `actions/task-changes.ts`), which moves the modification date of the task and registers the `actorId` among its actors. Only `insertTask` sets that date in its own query, as a task is not created without one, and calls `registerTaskActorWithChange` instead. A write that changes nothing records nothing and does not fail. Nothing keeps what a change was: a task has no history.
- Two kinds of writes record no change. The ones that change no task that remains: an actor, the settings, a connection, a project or a tag that is created, changed, moved or deleted, and a deleted task, whose subtasks only lose their parent task. And the writes of the inbox, which take no `actorId`: what a link tells and what the user saw of it are not changes to its task, though a signal moves its modification date, as the rule of the inbox tells.
- Update the guide of `mcp/setup-workflow-text.ts` in the same change as a feature that changes what an agent should do with a task (a status, the parent tasks, what the inbox creates) or what the guide tells of the application (what the inbox suggests, the integrations to enable): no check fails when it tells what the application no longer does.

## Actors

- An actor is whoever reads or changes a task: a session of an agent or the user of the client. It is a row of `actors` (tool, optional session id). A session of an agent registers itself with `createActorId`, and the actor of the client (id and tool `client`) is created by a migration and cannot be registered.
- A write that takes an `actorId` starts with `requireActor`, so an unknown `actorId` is refused even when the write changes nothing. `updateSettings` and `updateJiraConnection` take none: they are the user setting up the application.
- Only the `getTask` tool of the MCP server registers who reads a task (`registerTaskActor`), so that a session that only reads a task to work on it is among its actors. `listTasks` registers nobody, even when it gives the descriptions: going through the tasks of a project is not working on each of them. A read of the API registers nobody: the client reads the tasks it shows every few seconds.

## Database

- After a change to `database/schema.ts`, generate the migration with `db:generate` and commit it. Migrations are applied at startup.
- A migration that rebuilds `tasks`, `projects` or `tags` deletes the rows that cascade from them: migrations run in a transaction, where the `PRAGMA foreign_keys=OFF` that drizzle-kit writes does nothing, and SQLite empties a table before it drops it. One that rebuilds `tasks` also empties `parent_task_id` in every task, as its foreign key is `set null`. Do not generate one without rewriting it so that it keeps these rows and values, and check it on a copy of a database.
- A table that holds a part of a task deletes its rows with the task: its foreign key to the task is `onDelete: "cascade"`, and its column leads a key of the table (`links_task_id_url_unique`) or has an index, as SQLite looks these rows up for each task it deletes and reads the whole table without one.
- A query on the tasks narrows them with `isTaskActive`, which reads the index of the statuses, or with `isTaskArchived`, which keeps SQLite off that index so that the Archive page reads the one of `archivedAt` and `updatedAt` in the order of its sorting. A query that uses neither reads every task, archived ones included.
- The sorting by title, the `query` of `listTasks` and the titles that `findTasks` searches (`containsText` in `actions/conditions.ts`) go through `sort_key`, a SQL function that `openDatabase` registers on its connection (lower case, without diacritics), as SQLite compares texts byte by byte: a connection opened another way does not have it, nor `decode_url`, which gives the characters that an address encodes (`containsUrlPart`).
- A number that a query computes goes through `count()` or `.mapWith(Number)`, never `sql<number>` or `sum()` alone: `node:sqlite` gives Drizzle its integers as `bigint`, which the type hides and `JSON.stringify` refuses, and `sum()` returns a string.
- A list of ids read from the database goes in a query with `inJsonArray` of `actions/conditions.ts`, not `inArray`: SQLite refuses a query with more than 32,766 variables, and `inArray` takes one for each value. `inArray` is for a subquery and for a list that cannot grow, such as statuses.

## Settings, integrations and secrets

- A setting of the application is a row of `settings`, written once the setting is changed, with its value as JSON. `settingsSchema` in `actions/settings.ts` gives each setting its type and `DEFAULT_SETTINGS` the value it has until then: a new setting is added to both, without a migration.
- An integration added to the `enabledSignalKinds` and `enabledTaskSuggestionKinds` settings or a view added to `taskDisplays` needs its value in `DEFAULT_SETTINGS`, without a migration: `storedSettingsSchema` completes a value stored without it.
- A key added to another setting that is an object, or inside the display of a view, needs the same completion in `storedSettingsSchema`: the stored value replaces the whole default, and the settings could not be read by a user who had changed it.
- A setting that is removed needs a migration that deletes its stored value: the schema refuses an unknown setting, and no setting could be read by a user who had changed it.
- An integration or a view that is removed needs a migration that deletes what is stored of it, in the settings (`enabledIntegrations`, `enabledSignalKinds`, `enabledTaskSuggestionKinds`, `taskDisplays`) and, for an integration, in its connection, its task suggestions and its link observations: the schemas refuse an unknown integration or view, and no setting could be read by a user who had changed them.
- A setting has no foreign key: `updateSettings` refuses what a setting keeps of a project that does not exist, and `deleteProject` removes what it keeps of its project (`removeProjectWorkingDirectories`).
- An integration is a third-party tool the application works with, named by an id of `INTEGRATION_IDS` in `actions/settings.ts` (`claude-code`, `jira`, `github`). The `enabledIntegrations` setting lists the enabled ones.
- Repository, repository source: a repository is a clone on the machine of the backend that an enabled integration knows, named as that integration names it (`owner/name`, or its folder when the integration knows no remote repository of it) and found by its path. Two clones of one remote repository are two repositories. A repository source is what an integration knows of these clones, Claude Code being the only one for now. A working directory whose path is the one of a repository is named by it.
- Each integration has its router (`api/claude-code-routes.ts`, `api/jira-routes.ts`, `api/github-routes.ts`), which serves its routes under `/api/integrations/<id>` and refuses them with a 409 while the integration is disabled (`requireEnabledIntegration` in `api/enabled-integration.ts`).
- What an integration needs to reach its tool is its connection, a row of `integration_connections` with its value as JSON, and not a setting.
- A connection holds no secret, as the database is copied to every backup. A secret is kept in the login keychain of macOS, through `packages/backend/src/keychain/passwords.ts`, which gives it to `/usr/bin/security` through its standard input, never as an argument, which `ps` shows to every user of the machine.

## Release archive

- The archive of a release (`mise run archive`) holds `packages/backend/src`, `packages/backend/drizzle`, the client build and the production dependencies, in the layout of the repository, and an installed Hopla runs the backend from it. A file the backend reads at runtime from another folder must be copied by the task: `mise run archive-check`, which the CI runs, only fails without a file that the backend reads to start or to serve the page of the client and its script.
- The archive is built once, on the runner of the CI, and runs on every Mac: a production dependency with a native binary would hold the one of the runner alone.

## Tests and seed

- Tests live in `packages/backend/tests`, next to `src`, and run on an in-memory database.
- Tests that assert on actor ids open their database with `openTestDatabase`, which registers actors with fixed ids.
- The tests of the actions that only read share the sample tasks of `tests/actions/sample-tasks.ts`. The tests of the API, one file per router in `tests/api`, share the application and the sample tasks of `tests/api/sample-api.ts` when their router is given nothing that reaches the outside.
- Tests are top-level `test()` calls, without `describe`. A name is a sentence that states the behavior ("a deleted task is gone with its links, its tags and its actors"), and starts with the method and the path for a route ("PATCH /api/tags/:id answers 409 for the name of another tag and renames nothing").
- `beforeEach` opens a new database, and a file writes its own small helpers. Only `Date` is faked.
- What reaches the outside is injected with a default: `fetch` as the last parameter of a read, the reads and what reads the keychain as the last parameter of a router. Tests pass their own rather than mock a module, and never reach the keychain.
- The seed in `packages/backend/scripts` only writes through actions. A new entity or task field gets sample data there.

## Code patterns

- An action file reads top to bottom as pairs: the exported schema `<action>Input`, a `z.strictObject`, then the function `<action>(database, input: z.input<typeof <action>Input>)`, which starts by parsing its input, then opens `database.transaction`.
- A write returns the id of what it creates, and nothing otherwise. Queries are synchronous: `.get()`, `.all()`, `.run()`.
- What several actions share inside a transaction is a helper that takes the `Transaction` first and parses nothing: `require<Entity>` in `lookups.ts` returns the row or throws, `insert<Entity>` and `attach<Entity>` write and record the change of the task, `refuse<Case>` throws.
- A write compares before it writes, and returns early when nothing changes, before it records a change.
- An expected failure of an action is a class of `actions/errors.ts` that extends `ActionError`, named `<Entity>NotFoundError`, `<Entity>AlreadyExistsError` or `<Entity>PositionOutOfRangeError`, or after the case it refuses (`TaskHasSubtasksError`), with a message an agent can act on. An invalid input throws the `ZodError` of the schema.
- A router is a function `create<Resource>Routes(database)` that returns one chained `new Hono()`, so that the client gets its types. Params, query and body go through `zValidator`, which answers 400. A body schema is a `.pick()` of the input schema of its action, and the route adds `CLIENT_ACTOR_ID`.
- A route catches only the errors it names and throws the others again: not found is a 404, already exists or refused by a rule on parent tasks a 409, a position out of range a 400, each with `{ error: error.message }`. A read answers 200 with an explicit status, a creation 201 with `{ id }`, any other write 204 without a body.
- A read of an integration returns what happened as a union of statuses (`found`, `notFound`, `refused`, `unreachable`) and throws only for an answer it does not expect. It parses the answer of the tool with a Zod schema and maps it to its own type. Its router turns `notFound` into a 404 and the other failures into a 502 with `{ status }`.
