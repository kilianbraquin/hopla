---
paths:
  - "packages/backend/src/synchronization/**"
  - "packages/backend/src/integrations/synchronized-integration.ts"
  - "packages/backend/src/integrations/*/synchronized-integration.ts"
  - "packages/backend/src/integrations/*/*-observations.ts"
  - "packages/backend/src/integrations/{link-observation-schemas,link-comments-schema}.ts"
  - "packages/backend/src/integrations/*/link-observation-schemas.ts"
  - "packages/backend/tests/synchronizer.test.ts"
  - "packages/backend/tests/synchronization/**"
---

# Synchronization

- Name no integration in `synchronization/synchronizer.ts`: it reads the ones of `SYNCHRONIZED_INTEGRATIONS` (`synchronization/synchronized-integrations.ts`), each defined in `integrations/<id>/synchronized-integration.ts`. List a new one there: an integration that is not listed is not synchronized.
- Define what an integration observes of a link in `integrations/<id>/link-observation-schemas.ts` and list it in `integrations/link-observation-schemas.ts`: an observation of a service that is not listed is refused.
- Keep the order of the fields of an observation schema: a new observation is compared with the stored one by its JSON.
- Read the links of an integration in one request, or in as few as its service takes.
- Compare states and listen to no event: a change is found however long ago the last synchronization ran, and only what a link holds now is known.
- Let the failure of one integration stop neither the others nor the backend: an integration whose read fails records nothing and tells its status, and an unexpected failure is logged and told as `failed`.
- Keep what was observed of a link the credentials cannot see.
