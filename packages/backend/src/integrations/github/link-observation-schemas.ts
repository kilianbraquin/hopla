import { z } from "zod";
import type { LinkStatus } from "../../actions/link-observations.ts";
import { createLinkCommentsSchema } from "../link-comments-schema.ts";

export const githubLinkStatusSchema = z.strictObject({
  service: z.literal("github"),
  status: z.enum(["draft", "reviewNeeded", "changesRequested", "approved", "merged", "closed"]),
});

export function isMergedOrClosed(status: LinkStatus): boolean {
  return status.service === "github" && (status.status === "merged" || status.status === "closed");
}

export const githubLinkCommentsSchema = createLinkCommentsSchema("github");

// The checks of the last commit of a pull request, which can have none.
export const githubLinkChecksSchema = z.strictObject({
  service: z.literal("github"),
  state: z.enum(["passing", "failing", "running", "none"]),
});

export const githubLinkFinishedChecksSchema = z.strictObject({
  service: z.literal("github"),
  state: githubLinkChecksSchema.shape.state.extract(["passing", "failing"]),
});
