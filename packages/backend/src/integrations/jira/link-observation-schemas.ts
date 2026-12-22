import { z } from "zod";
import { createLinkCommentsSchema } from "../link-comments-schema.ts";

export const jiraLinkStatusSchema = z.strictObject({
  service: z.literal("jira"),
  name: z.string().min(1),
  category: z.enum(["new", "indeterminate", "done", "undefined"]),
});

export const jiraLinkCommentsSchema = createLinkCommentsSchema("jira");
