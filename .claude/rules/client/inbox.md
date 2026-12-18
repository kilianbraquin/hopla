---
paths:
  - "packages/client/src/components/inbox/**"
  - "packages/client/src/components/layout/nav-inbox.tsx"
  - "packages/client/src/pages/inbox-page.tsx"
  - "packages/client/src/lib/inbox*"
---

# Inbox

- Show the one action of a row at all times, not on hover, as a touch screen has no hover. The title of a section holds the same action for all its rows.
- Undo marking as seen and ignoring from their toast by calling the backend outside of a mutation of a component: the toast outlives the row it comes from.
- Give each row its own mutations, so that rows handled one right after the other do not wait for each other.
