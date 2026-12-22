import { z } from "zod";

export const githubLinkStatusSchema = z.strictObject({
  service: z.literal("github"),
  status: z.enum(["draft", "reviewNeeded", "changesRequested", "approved", "merged", "closed"]),
});

export const githubLinkCommentsSchema = z.strictObject({
  service: z.literal("github"),
  latestUnansweredCommentAt: z.iso.datetime().nullable(),
});

// The state the checks of a pull request finished in last: checks still running tell nothing yet.
export const githubLinkChecksSchema = z.strictObject({
  service: z.literal("github"),
  state: z.enum(["passing", "failing"]),
});
