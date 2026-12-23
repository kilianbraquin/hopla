# Code review

What a review of a change to this repository reports, at which severity, and what it leaves out. The conventions are in the `CLAUDE.md` files and the rules of `.claude/rules`: this file repeats none of them.

## Severity

- A change that breaks a line of the `CLAUDE.md` of the root or of its package, or of a rule of `.claude/rules` whose `paths` name a changed file, is Important.
- For each changed file, read the rules of `.claude/rules` whose `paths` name it: they tell what breaks without a check failing.
- A comment that tells what the code does is a Nit, never Important: report it with the variable or the function to extract and the name to give it.

## Always check

What no check of the repository tells:

- A line of a `CLAUDE.md`, of a rule or of this file that the change makes false and does not correct.
- A line added to a `CLAUDE.md` or a rule that only tells what the interface shows, where or how it looks: report it for the user to confirm, as only they know whether they decided it.
- A file renamed or moved that the `paths` of a rule named.
- A change of behavior of the backend that no test of `packages/backend/tests` covers.
- A migration of `packages/backend/drizzle` that rebuilds `tasks`, `projects` or `tags`.
- A `uses` of `.github/workflows` added or changed without `.github/workflows/actions.lock`.
- A file that the archive of a release does not hold and that the backend reads after it started, which `mise run archive-check` does not tell.
- A new word for a concept that the Vocabulary of `CLAUDE.md` or the code already names.
- A task feature that fails or shows less with every integration disabled.
- Code that shows or serves what an integration reads without checking that it is enabled (`useIsIntegrationEnabled`, `useEnabledSynchronizedIntegrationIds`, `useReadLinksOfEnabledIntegrations`, `requireEnabledIntegration`).
- An integration that imports from another one.
- Shared code that branches on Jira or GitHub by its name where a registry could hold what differs.

## Do not report

- What the CI checks: a failing test, lint, formatting, types, and the files, exports and dependencies that nothing uses.
- The files a tool writes: `CHANGELOG.md`, `.release-please-manifest.json`, `.github/workflows/actions.lock` and `pnpm-lock.yaml`.
- A missing test in the client, which has none.
- Code outside `packages/backend/src/integrations/<id>` that names a tool: a registry, the files of one integration, the address of a link, and what only one tool has (the sessions of Claude Code, the checks and the number of a pull request).
