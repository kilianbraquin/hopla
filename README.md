# Hopla

Personal task tracker that coding agents write through an MCP server, with a web client to see what to do next. The data stays in a local SQLite file.

![The tasks of a project in the web client](docs/project.webp)

![A parent task with its description, its subtasks and its links](docs/task.webp)

## What Hopla is

- The to-do list of all the work of a developer who codes with agents, the work without an agent included (a message to send, a review, a meeting to prepare).
- The agents write the tasks and keep them up to date. A task has a status, a description, links, a project, tags and, for a goal too big for a single task, subtasks: a coding agent finds, creates and updates the tasks through the MCP server while it works, and the web client is where you see what to do next, correct a task by hand and create one from its title alone.
- Hopla does not decide how the agent tracks the work: the instructions of the agent do, and a tool of the MCP server helps to write them (see [Claude Code](#claude-code)).
- Three integrations add to it, all disabled in a new database. Claude Code opens a session from a task. Jira and GitHub read the status and the comments of the links of a task, tell what changed on the row of the task, and suggest as tasks, in an inbox, the Jira issues assigned to you and the pull requests you are asked to review.

## What Hopla is not

- A to-do list you have to fill in by hand: the agents write the tasks, and you can still edit any of them yourself.
- A tool for a team: it has one user, on one machine, without account or authentication.
- A hosted service: the backend listens on `127.0.0.1` only and must never be exposed on a network (see [SECURITY.md](SECURITY.md)).
- A cross-platform application: it runs on macOS only, as it uses the login keychain and a LaunchAgent.

## Requirements

- macOS
- [Homebrew](https://brew.sh), which installs Hopla and the Node it runs on
- The [`gh` CLI](https://cli.github.com), signed in, for the GitHub integration
- The Claude desktop application, for the `claude://` links that open a Claude Code session
- A Jira API token, for the Jira integration

## Installation

Install Hopla with the full name of its formula, which is what makes Homebrew trust a formula that is not one of its own:

```sh
brew install kilianbraquin/tap/hopla
```

Start the service, a macOS LaunchAgent that serves the application on `http://127.0.0.1:2282`:

```sh
brew services start hopla
```

Check that it answers, then open it in a browser:

```sh
curl http://127.0.0.1:2282/health
```

```sh
hopla open
```

Install it as an application from the browser, so that it opens in its own window instead of a tab among the others: with the install icon of the address bar in Chrome or Edge, or with File > Add to Dock in Safari on macOS Sonoma or later. Firefox cannot install it.

## Claude Code

Declare the MCP server of the service for every project:

```sh
claude mcp add --transport http --scope user hopla http://127.0.0.1:2282/mcp
```

Hopla does not decide when your agent tracks a piece of work, what it writes in a task or who archives it: these are your workflow, which lives in the instructions of your agent. To choose it, send this message to your agent in a new session:

```
Set up my Hopla workflow
```

The agent proposes a whole workflow, which you accept as it is or adjust, then writes it to `~/.claude/rules/hopla.md`, which Claude Code loads in every project. When Hopla has no project yet, it then asks what you are working on and offers to create your first projects and tasks. Send the message again to revise your workflow, or edit the file by hand.

With another agent, add the HTTP MCP server `http://127.0.0.1:2282/mcp` to its user configuration, under the name `hopla`. Then send it the same message in a new session: it writes your workflow to its own instructions. The Coding agent tab of the settings gives both messages to send to any agent.

Every integration is disabled in a new database: enable Claude Code in the settings of the application to open its sessions from a task.

## Service

The service is a macOS LaunchAgent that the formula of Homebrew declares. It runs the backend of the installed release on `http://127.0.0.1:2282`, starts at login and restarts after a crash. Its database is `~/Library/Application Support/Hopla/hopla.db`.

The backend copies the database to `~/Library/Application Support/Hopla/backups` when it starts and every 24 hours after that, one file per day, and keeps the 30 most recent files. Before it applies a migration, it also copies the database to `hopla-before-<migration>.db` in that folder, a file it never removes.

The service runs with the `PATH` of its declaration, the folders of Homebrew then the ones of the system, where the GitHub integration looks for the `gh` CLI first. A `gh` that was installed another way (with mise, with nix or by hand) is found through the `PATH` of your login shell, which the service starts as an interactive one to read it.

The API token of the Jira integration is kept in the login keychain of macOS (an item named `hopla:jira:<site>`), not in the database, so that no backup holds it: a database that was restored or moved to another machine asks for the token again in the settings.

Check its state:

```sh
brew services info hopla
```

```sh
curl http://127.0.0.1:2282/health
```

The General tab of the settings tells when a newer release of Hopla is published, with the command that installs it. The backend asks GitHub for the latest release, and keeps what it found for an hour.

Update the tap before you upgrade Hopla: `brew upgrade` reads it again once a day at most, and does not find a release published since. Restart the service after every update of Hopla, the one of a `brew upgrade` without argument included: Homebrew removes the files of the previous release, which the running service still serves the client from.

```sh
brew update
brew upgrade hopla
brew services restart hopla
```

Read its logs:

```sh
tail -f "$(brew --prefix)/var/log/hopla.log" "$(brew --prefix)/var/log/hopla.err.log"
```

## Known limits

- The Claude Code integration finds the repositories of the machine in `~/.claude.json`, a state that Claude Code keeps for itself and does not document: a version of Claude Code that changes its shape breaks the list of the repositories until Hopla follows.
- The Claude Code integration reads the title of a session in its files of `~/.claude/projects`, which Claude Code does not document either: a version of Claude Code that changes its shape shows the sessions without their title until Hopla follows.
- Nothing was tested outside macOS.

## Contributing

Issues are welcome: a bug, a question or an idea. Pull requests are not expected: Hopla is a personal tool, and I may not review or merge them.

## Security

Hopla is a local application without authentication. [SECURITY.md](SECURITY.md) tells what it protects against and how to report a vulnerability.

## License

Hopla is under the [MIT license](LICENSE). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) holds the notices of the work of others that the repository copies or that a release ships.

GitHub, Jira, Confluence, Slack, Figma and Claude are trademarks of their owners, and their logos are shown only to name the service of a link or of an integration. Hopla is affiliated with none of them.

## Development

Development needs [mise](https://mise.jdx.dev), which installs Node and pnpm, not the service.

Clone the repository:

```sh
git clone https://github.com/kilianbraquin/hopla.git
cd hopla
```

Trust the mise configuration of the repository, then install Node and pnpm:

```sh
mise trust
mise install
```

Install the dependencies:

```sh
pnpm install
```

The first compilation of the client downloads the plugin that reads the message files from jsDelivr, then keeps it in `packages/client/project.inlang/cache`: it needs a network connection.

Create the development database with sample projects and tasks. The command fails when `data/hopla.db` already exists, which the first start of the backend creates:

```sh
pnpm --filter @hopla/backend db:seed
```

Start the development backend on `http://127.0.0.1:2283`, with its own database in `data/hopla.db` and its backups in `data/backups`, and the client on `http://localhost:2284`:

```sh
pnpm dev
```

In a shell of the repository, mise sets `HOPLA_PORT` to the port of the development backend: `hopla open` opens that one there, not the service.

Start a second instance next to it, from another worktree, on other ports:

```sh
mise exec -- env HOPLA_PORT=61283 HOPLA_CLIENT_PORT=61284 pnpm dev
```

Run the checks:

```sh
pnpm test
pnpm lint
pnpm format:check
pnpm typecheck
pnpm knip
```

Generate a migration after a change to `packages/backend/src/database/schema.ts`:

```sh
pnpm --filter @hopla/backend db:generate
```

Build the archive that a release ships, `dist/hopla-<version>.tar.gz`:

```sh
mise run archive
```

Start the backend from this archive, on a temporary database, and check that it answers:

```sh
mise run archive-check
```

A release is published by merging the pull request `chore: release <version>`, which [release-please](https://github.com/googleapis/release-please) opens on `main` and updates from its commits: it sets the version and writes `CHANGELOG.md`, then the CI attests the archive and attaches it to the GitHub release.

Check that a downloaded archive was built by the CI of this repository, which attests the ones of the releases after 1.14.0:

```sh
gh attestation verify hopla-<version>.tar.gz --repo kilianbraquin/hopla --signer-workflow kilianbraquin/hopla/.github/workflows/ci.yml --source-ref refs/heads/main
```

Homebrew installs a release once the formula of [kilianbraquin/homebrew-tap](https://github.com/kilianbraquin/homebrew-tap) names it: update its `url` and its `sha256`, the digest that the release gives for the archive.
