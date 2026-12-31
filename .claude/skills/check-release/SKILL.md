---
name: check-release
description: Check that the next release of Hopla brings no regression, by comparing main with the last release through the checks of the project, the whole diff, an upgrade of a real database and the interface, then tell whether it can be published. Use when the user is about to publish a release of Hopla, asks whether main or the next release is safe, or asks to look for regressions since the last release.
argument-hint: "[what to check more closely]"
---

# Check a release

Tell whether the next release of Hopla can be published, by comparing `origin/main` with the last release. The request can name an area to check more closely, which narrows nothing else.

A regression is what worked in the last release and no longer does, or what an upgrade loses. A change that a commit announces is not one, but it must do what the commit tells: a feature that does not work or a bug that is still there after its fix is a defect of the release. A defect the last release already has, and that no commit claims to fix, is reported apart. Settle a doubt by doing the same thing on both releases, not by reading the code again.

The outcome is a verdict: fix nothing and commit nothing, and merge the pull request of the release only once the user asks for it, as the merge publishes it.

## Steps

1. List what is released: the commits and the files changed since the last tag (`git fetch --tags origin`, then `git log` and `git diff --stat` from the tag to `origin/main`), and the pull request `chore: release <version>`, once the CI of the last commit of `main` is finished, as its `release` job updates it. Its notes must list each `feat`, `fix`, `perf` and `revert` among these commits, and its version follow from them. A `BEGIN_COMMIT_OVERRIDE` block in the description of a merged pull request replaces the message of its commit: the notes must follow the block. The other types raise no version and are left out of the notes, but they ship too: check them as well. When the notes have nothing to list, there is nothing to publish: say so. Continue only if the request asks whether `main` is safe or has regressions, as a `refactor` or a `chore` can break what works too.
2. Prepare both releases in a new folder of the scratchpad with `sh .claude/skills/check-release/scripts/prepare-releases.sh <folder>`. The code to check is the one of `<folder>/last-release` and `<folder>/next-release`, never the one of the checkout, which can be on another branch. Start the next release from `<folder>/archive/hopla`, its extracted archive, which is what the user installs. The commands below start from the checkout all the same, as mise trusts no new folder.
3. Run the checks of the project (the ones `CLAUDE.md` lists under Tooling) with `mise exec -- pnpm --dir <folder>/next-release <check>`, then `mise exec -- sh -c 'cd <folder>/next-release && mise-tasks/archive-check'`. Read the result of the CI on the last commit of `main` too: it does not run on the pull request of the release.
4. Read the whole diff, as below, and write down what each `feat` and `fix` announces, then each behavior the diff can break: these are what the next steps try first.
5. Try the upgrade, then the parts that changed, then the interface, as below.
6. Clean up, then give the verdict.

## Reading the diff

Read all of it, refactorings included: they announce no change, so what they change is a regression. Beyond what `REVIEW.md` always checks, look for what no test tells:

- A value that has a new name or is gone (a status, a setting, an integration, a parameter of an address): find who still holds the old one. It can be a stored row, a bookmarked address, a window left open on the last release, or an agent whose session listed the tools before the upgrade.
- A route or a function that answers something else (another status code, a new case, an error in place of `null`): read each of its callers, in the client too.
- A component or a function that was moved, merged or given a default: compare what each former caller passed with what it gets now.
- A dependency added or upgraded: it must work on the Node of Homebrew, which runs the service, and be in the archive.
- A leftover of the former name, with `git grep -w`: the `\b` of `git grep -E` matches nothing on macOS, and its empty result looks like a success.

## Upgrade

Start each script and each backend with the Node of the service, whose version can differ from the one of `mise.toml`, and with variables of your own: the shell can already hold the ones of `mise.toml`, which name the development database and the port of the user. Pick `<n>` as Running instances of `CLAUDE.md` tells, and reuse this prefix, called `<run>` below:

```bash
env HOPLA_DATABASE_PATH=<folder>/data/hopla.db HOPLA_BACKUP_FOLDER=<folder>/data/backups HOPLA_PORT=<n> "$(brew --prefix)/opt/node/bin/node"
```

1. Run `<run> .claude/skills/check-release/scripts/check-upgrade.ts <folder> <database>` on the file of `~/Library/Application Support/Hopla/backups` that was written last (`ls -t`, as the names do not sort by date). It migrates a copy with the last release, then with the next one, and prints what the next one changed and whether it reads the stored data, in names and counts alone. Never give it `hopla.db`, which the service writes to, and never start a backend on a copy of these data: it would synchronize them with the accounts of the user.
2. Explain what it prints:
   - A table that is not `unchanged` is explained by one of the migrations it names. The script cannot tell a rename from a loss: compare the counts of what is removed with the ones of what is added. A loss that no migration announces stops the release.
   - For a line `UNREADABLE`, check that the action still takes the input the script gives. If it does, the data cannot be read, which stops the release.
   - Name in the verdict what was read from neither database. A line `0 read` confirms nothing. The settings that are not stored are counted too, with their default: the rows of the `settings` table tell how many are. The task suggestions leave out the ones that are ignored, that a task already links to or whose kind `enabledTaskSuggestionKinds` does not list.
   - An error that tells the script is outdated, or that a file of `src`, a table or a column is not found, is no regression: what the script reads was renamed or moved. A dependency that is not found is one that the archive does not hold, which stops the release. Run a corrected copy of the script from `<folder>`, and report it in the verdict.
3. Create `<folder>/data`, then seed a database with `<run> <folder>/last-release/packages/backend/scripts/seed.ts`: the one of the user can lack the case that a migration changes.
4. Start the last release on it with `<run> <folder>/last-release/packages/backend/src/index.ts`. Change through it what the release touches, such as the settings, take a screenshot of the main pages, and leave a window open on it.
5. Stop it, run `check-upgrade.ts` on `<folder>/data/hopla.db`, then start the next release on it with `<run> <folder>/archive/hopla/packages/backend/src/index.ts`. When it applies a migration, check that it wrote `hopla-before-<migration>.db` in the backup folder first. Look at what the window left open does before reloading it.

## What changed

Call what the diff touches in both releases with the same input, and compare the answers: the API, the MCP server, the reading of pages. Write these scripts in `<folder>`, never in the checkout. One that imports a dependency goes in `packages/backend` of `<folder>/last-release` or `<folder>/next-release`, where Node finds it: `@modelcontextprotocol/client`, for the MCP server, is there and not in the archive.

Try the input that the change is about, then the one it could have broken: the former value, an empty or accented text, an address with a `%`, a site that does not answer.

Check that each `feat` and each `fix` does what it announces, in the browser when it shows there:

- Reproduce the bug of a `fix` on the last release before looking for it on the next one, on a seeded database and a port of its own, as the next release migrated the other database. A bug that was never reproduced is not confirmed as fixed: say so in the verdict.
- Try a feature through its main use, as its commit tells it. Neither its design nor each of its edge cases is judged here.

## Interface

Open the instance in the built-in browser, and go through what the diff touches, then through what every release must keep:

- the lists of the Tasks, project, tag and Archive pages, with their filters and their sorting;
- a task opened from a list, from the search and from `/tasks/<id>`, then closed, with the Back button too;
- a task created, then its title, its description, its status and its links edited;
- the task suggestions (their button on the Tasks page and the list it opens in place of the tasks), each tab of the settings, and an address that does not exist.

Do it at a wide width and at 375 px, and in both languages when the messages changed. Read the errors of the console at the end, and explain each of them.

What looks like a regression and is not one:

- A dialog stays half transparent while the browser pane is hidden, as its page is then in the background: show the pane before taking a screenshot.
- A task shows no signal once it was opened, as opening it marks them as seen: compare the signals on a task that no release opened.
- The seed enables no integration. Once GitHub is enabled, the instance reads the account of the user and replaces the seeded pull requests to review. Jira tells it is not connected, as the seed has no connection. Enable them only when the diff touches what they show, and tell the user.
- A key combination or a text typed in an open menu can fail to reach the page from the browser tools: do it with a click before concluding.

## Clean up

Stop the instances you started, by their process, close your tab, and delete the folder: it can hold what an integration read from the accounts of the user. Check that `git status` shows nothing of the check and that the service still answers on its port.

## Verdict

Answer in the language of the conversation, in this order:

1. Whether the release can be published, and the two commits that were compared.
2. Each regression: what broke, how to reproduce it, what the last release did, and the commit it comes from. Say which ones must be fixed before publishing.
3. Each `feat` or `fix` that does not do what it announces: what it does instead, how to reproduce it, and whether it stops the release.
4. What was checked, in a few lines.
5. What the upgrade asks of the user: the windows to reload, the sessions of agents to restart, the backup to restore to go back to the last release.
6. What was not tried or not confirmed, and why. A step that was skipped is named here, never left out.
7. What is left to do to publish, as Release in `CONTRIBUTING.md` tells. When nothing stops the release, end by asking whether to merge its pull request. When the notes have nothing to list, there is none: tell that nothing is to publish, and ask nothing.

## Merging

Once the user agrees, fetch first. If `main` has no commit since the check, merge. Otherwise that commit is released with the others:

1. Read its diff. When it can break something, run the steps again in a new folder, as the former one is deleted, and try only what it can break.
2. Read the notes of the pull request again, once the CI of `main` on this commit is finished.
3. Give the verdict on this commit and ask again: the agreement was for the release that was checked.
