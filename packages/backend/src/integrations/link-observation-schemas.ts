import {
  githubLinkChecksSchema,
  githubLinkCommentsSchema,
  githubLinkStatusSchema,
} from "./github/link-observation-schemas.ts";
import { jiraLinkCommentsSchema, jiraLinkStatusSchema } from "./jira/link-observation-schemas.ts";

// A new observation is compared with the stored one by its JSON: a schema whose fields change order
// would take every link of its integration for a changed one.
export const LINK_STATUS_SCHEMAS = [githubLinkStatusSchema, jiraLinkStatusSchema] as const;

// A comment of someone else is answered once the user comments after it on the same page.
export const LINK_COMMENTS_SCHEMAS = [githubLinkCommentsSchema, jiraLinkCommentsSchema] as const;

export const LINK_CHECKS_SCHEMAS = [githubLinkChecksSchema] as const;
