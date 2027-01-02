---
paths:
  - "packages/backend/src/synchronization/**"
  - "packages/backend/src/integrations/synchronized-integration.ts"
  - "packages/backend/src/integrations/*/synchronized-integration.ts"
  - "packages/backend/src/integrations/github/pull-request-activity.ts"
  - "packages/backend/src/integrations/jira/issue-activity.ts"
  - "packages/backend/tests/synchronizer.test.ts"
---

# Synchronization

- Name no integration in `synchronization/synchronizer.ts`: it reads the ones of `SYNCHRONIZED_INTEGRATIONS` (`synchronization/synchronized-integrations.ts`), each defined in `integrations/<id>/synchronized-integration.ts`. List a new one there: an integration that is not listed is not synchronized.
- Let the failure of a read stop neither the other read of its integration, nor the other integrations, nor the backend: a read that fails records nothing and its status is the one told of its integration, and an unexpected failure is logged and told as `failed`.
- Give each event of a followed link an `externalId` that stays the same from one reading to the next: `recordLinkEvents` takes an event with a new one for a new event, and tells again what the user has already seen.
- Never return an event for what the user of the integration did on a followed link: the task waits for the others, and nothing filters their own actions later.
