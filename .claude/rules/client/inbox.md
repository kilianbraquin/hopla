---
paths:
  - "packages/client/src/components/inbox/**"
  - "packages/client/src/components/layout/nav-inbox.tsx"
  - "packages/client/src/pages/inbox-page.tsx"
  - "packages/client/src/lib/inbox*"
---

# Inbox

- Keep the action of a row reachable without a hover, which a touch screen does not have.
- Undo ignoring from its toast by calling the backend outside of a mutation of a component: the toast outlives the row it comes from.
- Give each row its own mutations, so that rows handled one right after the other do not wait for each other.
