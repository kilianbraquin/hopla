import { z } from "zod";

export const jiraLinkStatusSchema = z.strictObject({
  service: z.literal("jira"),
  name: z.string().min(1),
  category: z.enum(["new", "indeterminate", "done", "undefined"]),
});

export const jiraLinkCommentsSchema = z.strictObject({
  service: z.literal("jira"),
  latestUnansweredCommentAt: z.iso.datetime().nullable(),
});
