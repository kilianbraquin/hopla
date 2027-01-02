# Hopla

Personal task tracker that coding agents write through an MCP server, with a web client to see what to do next. The data stays in a local SQLite file.

![The tasks of a project in the web client](docs/project.webp)

![A parent task with its description, its subtasks and its links](docs/task.webp)

## What Hopla is

- The to-do list of all the work of a developer who codes with agents, the work without an agent included (a message to send, a review, a meeting to prepare).
- The agents write the tasks and keep them up to date, through the MCP server, while they work. The web client is where you see what to do next, correct a task by hand and create one from its title alone.
- A task has a status, a description, links, a project, tags and, for a goal too big for a single task, subtasks.
- You decide how your agent tracks the work: the rules are in its own instructions, and Hopla helps it to write them (see [Connect your coding agent](#3-connect-your-coding-agent)).

## What Hopla is not

- A to-do list you have to fill in by hand: the agents write the tasks, and you can still edit any of them yourself.
- A tool for a team: it has one user, on one machine, without account or authentication.
- A hosted service: the backend listens on `127.0.0.1` only and must never be exposed on a network (see [SECURITY.md](SECURITY.md)).
- A cross-platform application: it runs on macOS only, as it uses the login keychain and a LaunchAgent.

## What it looks like in use

With the workflow that Hopla recommends, a piece of work goes like this:

1. You think of something while your agent works on another subject: "later, let customers save several delivery addresses". The agent creates the task `Hopla#16` in the right project, and goes on with its work.
2. A few days later, you see the task in Hopla and send "start Hopla#16" in a new session. The agent reads the task, sets it to in progress and gets to work.
3. The agent opens a pull request, adds it to the links of the task and sets the task to waiting for the activity of its links, as a colleague has to review it. With the GitHub integration, a bell marks the task once your colleague comments, asks for changes or approves, and the task tells who did what. The Jira integration does the same for the tickets of a task, such as once someone answers your question.
4. You tell the agent that the pull request is merged. It sets the task to done, which moves it to the archive.

## Getting started

### 1. Install Hopla

You need macOS and [Homebrew](https://brew.sh). Each integration has its own requirements, which can wait (see [Integrations](#integrations)).

Install Hopla with the full name of its formula, which is what makes Homebrew trust a formula that is not one of its own:

```sh
brew install kilianbraquin/tap/hopla
```

Homebrew also installs Node, which Hopla runs on, and its dependencies: about twenty formulas and a few hundred megabytes, less if you already have some of them.

### 2. Open it

Start the service, which runs Hopla in the background and starts it again at each login:

```sh
brew services start hopla
```

Open Hopla in your browser, on `http://127.0.0.1:2282`:

```sh
hopla open
```

If the page does not load, wait a few seconds and reload it, then look at the state and the logs of the [service](#service).

You can install it as an application from the browser, so that it opens in its own window instead of a tab among the others: with the install icon of the address bar in Chrome or Edge, or with File > Add to Dock in Safari on macOS Sonoma or later. Firefox cannot install it.

### 3. Connect your coding agent

Any agent that supports HTTP MCP servers works. Send it the two messages that the first task of a new Hopla gives: the second one also asks the agent to mark that task as done. They are below too, without that part, and in the Coding agent tab of the settings.

Connect the agent with this message:

```
Add the HTTP MCP server http://127.0.0.1:2282/mcp to your user configuration, under the name hopla
```

With Claude Code, you can run this command instead:

```sh
claude mcp add --transport http --scope user hopla http://127.0.0.1:2282/mcp
```

Then choose how the agent tracks your work, with this message in a new session:

```
Set up my Hopla workflow
```

The agent proposes a whole workflow (when to create a task, what to write in it, who archives it), which you accept as it is or adjust. It writes the workflow to its own instructions, `~/.claude/rules/hopla.md` for Claude Code. When Hopla has no project yet, it then asks what you are working on and offers to create your first projects and tasks.

The workflow applies from the next session. To change it, send the message again or edit the file by hand.

## Integrations

The integrations are optional and disabled at first: enable the ones you want in the Integrations tab of the settings.

| Integration | What it adds                                                                                                                                                      | What it needs                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Claude Code | Opens a Claude Code session from a task, in a working directory of its project                                                                                    | The Claude Desktop application                                         |
| GitHub      | Shows on a task the status of its pull requests, tells what others do on them while the task waits for it, and suggests as tasks the ones you are asked to review | The [`gh` CLI](https://cli.github.com), signed in with `gh auth login` |
| Jira        | Shows on a task the status of its issues, tells what others do on them while the task waits for it, and suggests as tasks the ones assigned to you                | A Jira API token, which the settings help you to create                |

## Your data

Your tasks are in a SQLite database on your machine, `~/Library/Application Support/Hopla/hopla.db`.

The backend copies the database to `~/Library/Application Support/Hopla/backups` when it starts and every 24 hours after that, one file per day, and keeps the 30 most recent files. Before it applies a migration, it also copies the database to `hopla-before-<migration>.db` in that folder, a file it never removes.

The API token of the Jira integration is kept in the login keychain of macOS (an item named `hopla:jira:<site>`), not in the database, so that no backup holds it: a database that was restored or moved to another machine asks for the token again in the settings.

## Update

The General tab of the settings tells when a newer release of Hopla is published, with its changelog and the command that installs it:

```sh
brew update && brew upgrade hopla && brew services restart hopla
```

- `brew update` comes first: `brew upgrade` reads the tap again once a day at most, and does not find a release published since.
- Restart the service after every update of Hopla, the one of a `brew upgrade` without argument included: Homebrew removes the files of the previous release, which the running service still serves the client from.

## Uninstall

Stop the service, then uninstall Hopla. Homebrew also removes the dependencies that nothing else uses:

```sh
brew services stop hopla
```

```sh
brew uninstall hopla
```

Your data stays on the machine, so that you find your tasks again if you reinstall Hopla. To remove everything:

- Delete the folder `~/Library/Application Support/Hopla`, which holds the database and its backups: your tasks are lost for good.
- Delete the logs: `rm "$(brew --prefix)/var/log/hopla.log" "$(brew --prefix)/var/log/hopla.err.log"`.
- Delete every item whose name starts with `hopla:jira:` in the Keychain Access application, if you connected Jira.
- Remove the application you installed from the browser, if you did.
- Remove the MCP server from your agent (`claude mcp remove --scope user hopla` for Claude Code), and the workflow from its instructions (`~/.claude/rules/hopla.md` for Claude Code).
- Remove the tap from Homebrew: `brew untap kilianbraquin/tap`.

## Service

The service is a macOS LaunchAgent that the formula of Homebrew declares. It runs the backend of the installed release and restarts it after a crash.

The service runs with the `PATH` of its declaration, the folders of Homebrew then the ones of the system, where the GitHub integration looks for the `gh` CLI first. A `gh` that was installed another way (with mise, with nix or by hand) is found through the `PATH` of your login shell, which the service starts as an interactive one to read it.

Check its state:

```sh
brew services info hopla
```

```sh
curl http://127.0.0.1:2282/health
```

Read its logs:

```sh
tail -f "$(brew --prefix)/var/log/hopla.log" "$(brew --prefix)/var/log/hopla.err.log"
```

## Known limits

The Claude Code integration reads files that Claude Code does not document: `~/.claude.json` for the list of the repositories, and `~/.claude/projects` for the titles of the sessions. When a version of Claude Code changes their shape, the list breaks or the sessions have no title until Hopla follows.

## Contributing

Issues are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) tells what to expect of a pull request and how to run Hopla from its sources.

## Security

Hopla is a local application without authentication. [SECURITY.md](SECURITY.md) tells what it protects against and how to report a vulnerability.

## License

Hopla is under the [MIT license](LICENSE). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) holds the notices of the work of others that the repository copies or that a release ships.

GitHub, Jira, Confluence, Slack, Figma and Claude are trademarks of their owners, and their logos are shown only to name the service of a link or of an integration. Hopla is affiliated with none of them.
