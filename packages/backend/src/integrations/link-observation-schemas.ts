import { z } from "zod";
import {
  githubLinkChecksSchema,
  githubLinkCommentsSchema,
  githubLinkFinishedChecksSchema,
  githubLinkStatusSchema,
} from "./github/link-observation-schemas.ts";
import { jiraLinkCommentsSchema, jiraLinkStatusSchema } from "./jira/link-observation-schemas.ts";

// A new observation is compared with the stored one by its JSON: a schema whose fields change order
// would take every link of its integration for a changed one.
export const linkStatusSchema = z.discriminatedUnion("service", [
  githubLinkStatusSchema,
  jiraLinkStatusSchema,
]);

export const linkCommentsSchema = z.discriminatedUnion("service", [
  githubLinkCommentsSchema,
  jiraLinkCommentsSchema,
]);

export const linkChecksSchema = githubLinkChecksSchema;

export const linkFinishedChecksSchema = githubLinkFinishedChecksSchema;

export { isMergedOrClosed } from "./github/link-observation-schemas.ts";
