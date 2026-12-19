---
paths:
  - "packages/backend/src/integrations/github/**"
  - "packages/backend/src/api/github-routes.ts"
  - "packages/backend/tests/integrations/github/**"
  - "packages/backend/tests/api/github.test.ts"
---

# GitHub

- Do not store the connection to GitHub: it is the one of the `gh` CLI, asked for its token each time one is needed (`gh auth token`), and the token never leaves the backend.
- Send every read of GitHub through `requestGithub` in `integrations/github/requests.ts`.
- Read a pull request with its review decision in one GraphQL request: the REST API does not tell the decision, only the reviews it would have to be worked out from.
- The service finds `gh` through the `PATH` of its declaration (the formula of Homebrew), then through the one of the login shell of the user, started as an interactive one: look at what that shell loads when the connection is `cliMissing` where a terminal finds `gh`.
- Record the checks of a pull request only once they pass or fail, and keep the state they finished in last while they run, for a pull request without any check and for a merged or closed one: a state read while they run depends on when the synchronization runs, which would signal one push and not the next.
