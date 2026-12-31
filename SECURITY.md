# Security

## Threat model

Hopla is a local application for one user. It has no account and no authentication: whoever reaches its port reads and changes every task.

- The backend listens on `127.0.0.1` only. Do not expose it on a network: no reverse proxy, no tunnel, no port forwarding.
- Every route checks the `Host` and `Origin` headers of a request, so that a web page opened in a browser of the machine cannot reach the backend through DNS rebinding.
- Any program that runs on the machine as the user can reach the backend, read the database file and its backups. Hopla does not protect against it.
- The database holds no secret. The API token of the Jira integration is kept in the login keychain of macOS. The GitHub integration stores no token: it asks the `gh` CLI for the one of its session (`gh auth token`) each time it needs one.
- The Jira and GitHub integrations only read: Hopla sends no request that changes anything on either service. For GitHub, this comes from the code of Hopla and not from the token, which keeps every right of the `gh` session. A Jira API token can be limited to the `read:jira-user` and `read:jira-work` scopes, the only ones Hopla needs.
- The GitHub integration starts the login shell of the user to read its `PATH` when the service does not find the `gh` CLI in its own: the startup files of that shell run as they do in a terminal.
- The backend reads the page of a link to show its title, and refuses the addresses of a private network.
- The backend asks GitHub for the releases of Hopla, without a token, when the settings of an installation made with Homebrew show its version and when any installation opens the changelog, whether the GitHub integration is enabled or not.
- The MCP server gives a coding agent the same rights as the web client. What an agent reads in a task (a title, a description, the page of a link) is data written by others, which can try to instruct it.

## Supported versions

Only the latest release and the latest commit of `main` get security fixes.

## Reporting a vulnerability

Report a vulnerability in private, through the "Report a vulnerability" button of the [Security tab](https://github.com/kilianbraquin/hopla/security) of the repository, not in a public issue.

Hopla is a personal project without a guaranteed response time.
