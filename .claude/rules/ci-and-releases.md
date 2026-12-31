---
paths:
  - ".github/workflows/*"
  - ".oxfmtrc.json"
  - ".release-please-manifest.json"
  - "release-please-config.json"
  - "CHANGELOG.md"
---

# CI and releases

- Run `gh actions-lock` (the `github/gh-actions-lock` extension) after adding or changing a `uses` of `.github/workflows`: it locks each action to a commit in `.github/workflows/actions.lock`, a file never edited by hand, and GitHub refuses to run a locked workflow that uses an action the file does not hold, which no local check tells.
- Keep `CHANGELOG.md` and `.release-please-manifest.json` out of the formatter (`.oxfmtrc.json`): release-please does not write them as `oxfmt` does, and a `format:check` that fails on the commit of a release keeps the `release` job from creating its tag.
