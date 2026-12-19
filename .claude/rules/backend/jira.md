---
paths:
  - "packages/backend/src/integrations/jira/**"
  - "packages/backend/src/actions/jira-connection.ts"
  - "packages/backend/src/api/jira-routes.ts"
  - "packages/backend/tests/integrations/jira/**"
  - "packages/backend/tests/{actions/jira-connection,api/jira}.test.ts"
---

# Jira

- Never return the API token from a route and never store it in the database: it lives in the keychain (`integrations/jira/api-token.ts`), in an item named after the site and the email it was given with, so that it is only sent to that site and to the Atlassian API.
- Write the token to the keychain before storing the connection: a connection is not stored without its token.
- Tell a token the keychain does not hold as a state of the connection (`apiTokenMissing`), not as a failure: it is missing after the database was restored or moved to another machine, or once the site or the email of the connection changed.
- Send every request of a connection that holds a cloud id to the Atlassian API (`https://api.atlassian.com/ex/jira/<cloudId>`): the site itself refuses a token with scopes.
- Send every read of Jira through `requestJira` in `integrations/jira/requests.ts`, and through `sendToJira` and `isRefusal` only a read that gives a 404 a meaning of its own (`readIssue`, `checkConnection`): a read that handles its own failures misses the next failure case added to `requestJira`.
- Change the `integration_jira_api_token_scopes` message of the client with a read that needs another scope than `read:jira-user` and `read:jira-work`: the connection dialog names the scopes a token needs.
- Answer 404 for an issue of a site other than the one of the connection: the same key names another issue there.
- Read the comments of the issues with their status, in the same request, and keep nothing between two synchronizations: Jira limits the requests of an API token, not the fields they ask for.
