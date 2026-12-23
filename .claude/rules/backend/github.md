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
- Record the checks of a pull request in every state, running and none included, so that the result of a previous commit is not shown as the current one.
- Keep recording the checks of a pull request once it is merged or closed: a failure whose fix is merged between two synchronizations would else stay the last one observed, and stay signaled.
