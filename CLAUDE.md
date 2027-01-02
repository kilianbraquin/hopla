# Hopla

Personal task tracker: a Hono backend (SQLite, MCP server, API) and a React client. Commands are in `CONTRIBUTING.md`, the ones of the service in `README.md`.

The conventions of each package are in its own file, `packages/backend/CLAUDE.md` and `packages/client/CLAUDE.md`, which Claude Code loads once it reads a file of that package. Read the one of a package before planning a change to it.

Open a file with `Read`, or with a `cat`, a `head` or a `sed -n` of that file alone, before changing it: Claude Code then loads the rules of `.claude/rules` whose `paths` name it. It loads none for a command that is given several files, for a loop, for a pipe or for a script that changes the file (`sed -i`).

## Product

Hopla is the to-do list of all the work of a developer who codes with agents: the agents create the tasks and keep them up to date, and the user reads there what to do next. A change to a feature or a page is judged against these:

- Do not design a feature that relies on the user writing a task or keeping it up to date: an agent creates the tasks and updates them while it works, and a task the user has to write is one the application failed at.
- Keep editing a task by hand as good as the rest of the interface: the user corrects what an agent wrote, files a task (its project, its tags, its status) and creates one when no agent is at hand, and an interface that is poor to edit with is no success of the agents.
- Add no state of a task that someone has to keep up to date when Hopla can observe it instead (the activity of a task, what its links tell): neither the user nor an agent maintains a priority or what a task waits for when its links tell it, and a state that lies is worse than none. The `WAITING` status is the exception: an agent sets it, as the links do not tell every wait.
- Show what matters in the lists the user already reads, not on a page to go to: a tag used for the priority grouped its tasks without bringing them forward, and its page had to be remembered.
- Add no integration that needs a credential the machine does not already hold, as Slack does with an application to install in the workspace: what Jira and GitHub do not read comes in through the agent, which has its own connectors.
- Keep the new session action for carrying a task out, not for creating one: the user creates a task from a session they opened themselves or from the new task dialog.

## Instruction files

- The `CLAUDE.md` of a package holds what applies to code that is not written yet: a convention, a pattern, a trap that the code around it does not show.
- What only one feature needs, or only a change to a few known files, is a rule, `.claude/rules/<package>/<feature>.md`, or `.claude/rules/<feature>.md` when it is not about one package alone. Choose a rule over a `CLAUDE.md` whenever its `paths` can name such a file: a `CLAUDE.md` is loaded whole, even for a change that does not need the line.
- A change that makes a line of an instruction file false corrects it in the same commit. A change that adds what the code tells adds no line.
- Check the rules whose `paths` named a file when renaming or moving it: `packages/backend/tests/instruction-rules.test.ts` fails for a path that names no file, but passes when another file still matches its wildcard.
- How to write a line, and the size a file keeps, are in `.claude/rules/instruction-files.md`: read it before adding or changing one.

## Git

- Never force-push `main`: give the command to run instead.
- A commit message, and the title of a pull request, which its squash commit takes, follow Conventional Commits without a scope or a body: `<type>: <description>`, in the imperative, in lower case and without a final period. The type is the one the diff tells, not the one of the request, and the most significant one when there are several.
- Write the description of a `feat`, `fix`, `perf` or `revert` for the user who reads the changelog in the settings: what they can now do or see, or the problem that a `fix` solves, in the words of the interface (`fix: stop a field from flashing its old value after an edit`, not `fix: keep the new value of a field shown while it is saved`).
- A fix of what no release holds yet is a `chore`: no user met its problem.
- Never write a `!` or a `BREAKING CHANGE` footer without being asked: release-please raises the major for either, and a breaking change is the user's to declare.

## Releases

- Never create a tag or a GitHub release by hand: a release is the merge of the pull request `chore: release <version>` that release-please keeps open on `main`, after which the `release` job of `.github/workflows/ci.yml` creates both, and release-please looks for the tag of the last release to know where the next changelog starts.
- Never change the `version` of the root `package.json`, `CHANGELOG.md` or `.release-please-manifest.json` by hand: release-please writes them in the pull request of a release, and reads the last released version from the manifest.

## Running instances

- The service (LaunchAgent `sh.brew.hopla`, installed by Homebrew) runs the installed release, not a checkout, on port 2282 with the real database: no change or build of a checkout reaches it, only a release followed by `brew upgrade hopla`.
- Never restart, reinstall or stop the service, and never write to its database: give the command to run instead.
- Development uses `data/hopla.db` and defaults to port 2283 (backend) and 2284 (Vite). These two ports are the user's: several agents work on this project at once, so start your own instance on two other ports, with `<n>` picked at random between 61000 and 61998, and use them for any manual check: `mise exec -- env HOPLA_PORT=<n> HOPLA_CLIENT_PORT=<n+1> pnpm dev`. The variables go after `mise exec --`, which overrides the ones set before it.
- The development database is disposable: `pnpm --filter @hopla/backend db:reset` deletes it and seeds it again with sample projects and tasks. Run it with the development server stopped, when starting work in a worktree (new or reused) and after any change to the seed or the schema.
- Environment variables come from `mise.toml`. In a shell without mise activated, run commands through `mise exec --`.

## Vocabulary

A concept has one word, in the backend and in the client. These are the ones a new name reuses, with the ones `packages/backend/CLAUDE.md` defines (actor, integration, setting, repository):

- Archived, active: a task is archived once its status is final, `DONE` or `CANCELED` (`FINAL_TASK_STATUSES` and `ACTIVE_TASK_STATUSES` in the backend, `ARCHIVED_STATUSES` in the client), and active otherwise.
- Waits for, fulfilled: a task in `WAITING` can tell what it waits for (`waitingFor`), one kind of thing at a time: a date, other tasks, which are its awaited tasks, or the activity of its links. A wait for a date or for tasks is fulfilled once that has come (`isFulfilled`), which the backend computes at each read and the interface tells as the end of the wait: nothing stores it, and the status does not change on its own.
- Followable, followed link: a link is followable while its address is the one of a pull request or of an issue of the connected Jira site and its integration is enabled, whether its task waits or not (`followableUrls`). A followed link is a link to a pull request or to a Jira issue whose activity its task waits for (`linkActivity`), from the start of the wait to its end, and its task tells the followable ones alone.
- Link event: a link event is what someone else than the user did on a followed link during the wait (a comment, a review, commits, a change of status, of title or of description) or checks that failed: it is told until it is seen, unless the settings disable its activity.
- Selected: the selected task is the one a page shows in a dialog over it, named by `?task=` in its address, whether its rows list the task or not.
- View, listed: a view is a page that lists tasks (`tasks`, `project`, `tag` and `archive`), and every view but the Archive page keeps its own sorting. A task is listed when it is among the rows of a view.
- Parent task, subtask, grouped: a parent task is a task that has subtasks, which are tasks of its project, on a single level. A subtask is grouped while its parent task is active.
- Task suggestion, ignored, seen, inbox, synchronization: the words of what the integrations tell. Read their definitions in `.claude/rules/inbox-vocabulary.md` before using one or naming something close to them.
- Working directory: a folder of the machine of the user that a new Claude Code session opens in, named by its path. A project has its working directories, in an order of its own, which the `workingDirectoriesByProjectId` setting keeps, and two projects can have the same one.
- Filters, view filters: the filters of a task list are what its page asks the backend for (`TaskFilters`: its project or its tag, its archived or its active tasks), which the user does not change. Its view filters are what the user narrows its rows to (`ViewFilters` and the query on the Archive page, `useListedStatuses` elsewhere), which `listTasks` applies (`anyOfStatuses`, `anyOfProjectIds`, `anyOfTagIds` and `query`).

## Integrations

- Hopla is a to-do application that works with every integration disabled: creating, listing, changing and archiving a task need none, and what an integration adds (a menu item, a task suggestion) is shown only while it is enabled.
- An integration imports nothing from another one: each is enabled, disabled and removed alone.
- Shared code never branches on Jira or GitHub by its name: it reads what differs from a registry that each integration feeds, so that a new one changes its own files and the registries alone. Only the address of a link is read by its tool (`links/addresses.ts`, `recognizeLink`).
- What only one tool has (the sessions of Claude Code) needs no registry: with one member, it would guess what a second one needs.

## TypeScript

- Exports are named, never default (the configuration file of a tool that asks for one is the exception, as the ones of Vite, Drizzle Kit and Paraglide are). A component, a hook and a helper are `function` declarations, not arrow constants.
- A shape is a `type`, never an `interface`, and nothing is an `enum`, which `erasableSyntaxOnly` refuses: a list of values is an `as const` array.
- A type the backend already tells is inferred from it, never written again: `z.infer` of a schema in the backend, `InferResponseType` of a route in `src/lib/api.ts`, then `Pick<TaskSummary, "id" | "title">` for what a component needs of it.
- A condition compares a missing value explicitly (`=== undefined`, `=== null`), as `noUncheckedIndexedAccess` makes every indexed read optional.
- A constant is in upper snake case and carries its unit (`REFETCH_INTERVAL_IN_MILLISECONDS`).
- The backend imports a file with its `.ts` extension and a relative path. The client imports with the `@/` alias, without extension.
- A required environment variable is read with `requireEnvironmentVariable`, which throws when it is missing.
- A comment tells why, never what the code does: what would need such a comment is extracted into a variable or a function whose name tells it (Extract Variable, Extract Function).

## Tests

- In the backend, write or update tests on your own whenever they are useful (a new action, a behavior change, a bug fix), without waiting to be asked.
- The client has no tests: do not add any unless asked.

## Tooling

- The checks of a change are `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm knip`, run from the root: run them before reporting a change to the code as done, and say which one was not run.
- Formatting and lint use OXC (`oxfmt`, `oxlint`), not Prettier or Biome.
- Knip finds the files, exports and dependencies that nothing uses (`pnpm knip`), once with the tests and the seed and once without them (`--production`), which reports what only a test uses: an export kept for the tests alone is tagged `/** @internal */`. It leaves out the exports of the shadcn components and `src/lib/utils.ts`, the `utils` alias the shadcn CLI writes its imports to.
- `drizzle-orm` and `drizzle-kit` are pinned to an exact release candidate: do not upgrade them in passing.
- The three `@dnd-kit` packages of the client are pinned to the same exact version: `@dnd-kit/react` re-exports neither the activation constraints of `@dnd-kit/dom` nor the modifiers of `@dnd-kit/abstract`.
- Do not add entries to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`: pin an older version instead.
