---
paths:
  - "packages/backend/src/links/**"
  - "packages/backend/tests/links/**"
---

# Addresses of the links

- Import types alone in `links/addresses.ts`: it is the only code of the backend the client runs (`@hopla/backend/link-addresses`), so it loads nothing that needs Node, which oxlint checks (`no-restricted-imports` in `.oxlintrc.json`). The integrations import it, and it imports no code of theirs.
- Read what an address names (the key of a Jira issue, a pull request of GitHub) here and nowhere else: the client reads these pages with this file, never again on its own.
- Keep the part `sharedAddressPartOf` gives a page (the key of a Jira issue, the repository of a pull request) in every address `canonicalAddressOf` takes for that page: the task suggestions (`actions/task-suggestions.ts`) and the record of the status read with a page (`recordLinkObservationsOfPage`) only parse the links that contain it, and would miss the others without an error.
