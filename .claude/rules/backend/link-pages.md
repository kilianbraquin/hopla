---
paths:
  - "packages/backend/src/link-pages/**"
  - "packages/backend/src/api/link-page-routes.ts"
  - "packages/backend/tests/link-pages/**"
  - "packages/backend/tests/api/link-pages.test.ts"
---

# Pages of the links

- Never read a page of a private network, the machine of the backend included: a link would have the backend ask a machine that only it can reach.
- Read a page with the fetch of `createPublicFetch` (`link-pages/public-fetch.ts`), never with the one of Node: it checks the address of each connection, the ones of the redirects included, while a name checked before the request can lead to another address once the connection opens.
- Never return a favicon that a page declares without asking `isOnPublicNetwork` (`link-pages/site-networks.ts`): the browser of the user, which no check of a connection protects, would ask a machine of a private network for it. The default favicon needs no check, as it is on the site that the connection reached.
- Return the address of a favicon without fetching it: the client loads it from the site itself.
- Store nothing of a page: one that was read is kept a day in memory (`createLinkPageReader`), and one that was refused or out of reach is asked for again at the next read.
