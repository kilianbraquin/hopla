---
paths:
  - "packages/backend/src/link-pages/**"
  - "packages/backend/src/api/link-page-routes.ts"
  - "packages/backend/tests/link-pages/**"
  - "packages/backend/tests/api/link-pages.test.ts"
---

# Pages of the links

- Never read a page of a private network, the machine of the backend included: a link would have the backend ask a machine that only it can reach. Ask `findSiteNetwork` in `link-pages/site-networks.ts` before each request, and follow the redirects by hand, as each of them may lead to a private network.
- Read a page with the fetch of `createPublicFetch` (`link-pages/public-fetch.ts`), never with the one of Node: it checks the addresses that the connection opens, while a name can lead to another address once `findSiteNetwork` has answered. It does not replace `findSiteNetwork`, as a URL that holds an address is not looked up.
- Never return a favicon of a private network: the browser of the user would ask a machine of that network for it.
- Return the address of a favicon without fetching it: the client loads it from the site itself.
- Store nothing of a page: one that was read is kept a day in memory (`createLinkPageReader`), and one that was refused or out of reach is asked for again at the next read.
