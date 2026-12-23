import { z } from "zod";
import type { LinkChecks, LinkStatus } from "../../actions/link-observations.ts";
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

export type LinkFinishedChecks = LinkChecks & { state: "passing" | "failing" };

export function areChecksFinished(checks: LinkChecks): checks is LinkFinishedChecks {
  return checks.state === "passing" || checks.state === "failing";
}
