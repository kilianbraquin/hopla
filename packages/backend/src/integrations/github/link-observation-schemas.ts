import { z } from "zod";
import { createLinkCommentsSchema } from "../link-comments-schema.ts";

export const githubLinkStatusSchema = z.strictObject({
  service: z.literal("github"),
  status: z.enum(["draft", "reviewNeeded", "changesRequested", "approved", "merged", "closed"]),
});

export const githubLinkCommentsSchema = createLinkCommentsSchema("github");

// The state the checks of a pull request finished in last: checks still running tell nothing yet.
export const githubLinkChecksSchema = z.strictObject({
  service: z.literal("github"),
  state: z.enum(["passing", "failing"]),
});
