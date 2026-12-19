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
- The service finds `gh` through the `PATH` of its declaration (the formula of Homebrew for an installed Hopla, `mise.toml` for a checkout), not through the one of a shell: look there when the connection is `cliMissing` where a shell finds `gh`.
