# Contributing

Issues are welcome: a bug, a question or an idea. Pull requests are not expected: Hopla is a personal tool, and I may not review or merge them.

## Development

Development needs [mise](https://mise.jdx.dev), which installs Node and pnpm.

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

Create the development database with sample projects and tasks, with the development server stopped, as the command first deletes `data/hopla.db` when it exists:

```sh
pnpm --filter @hopla/backend db:reset
```

Start the development backend on `http://127.0.0.1:2283`, with its own database in `data/hopla.db` and its backups in `data/backups`, and the client on `http://localhost:2284`:

```sh
pnpm dev
```

In a shell of the repository, mise sets `HOPLA_PORT` to the port of the development backend: `hopla open` opens that one there, not the Hopla that Homebrew installed.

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

## Release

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

Homebrew installs a release once the formula of [kilianbraquin/homebrew-tap](https://github.com/kilianbraquin/homebrew-tap) names it, which nothing does on its own: once the `archive` job of the release has run, update its `url` and its `sha256`, the digest that the release gives for the archive.
