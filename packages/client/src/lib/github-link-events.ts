import type { LinkEvent } from "@/lib/api";
import type { LinkEventSentence } from "@/lib/link-events";
import { m } from "@/paraglide/messages.js";

const GITHUB_LINK_EVENT_SENTENCES = {
  comment: m.link_event_comment,
  approved: m.github_link_event_approval,
  changesRequested: m.github_link_event_changes_request,
  commits: m.github_link_event_commits,
  merged: m.github_link_event_merge,
  closed: m.github_link_event_closing,
  failedChecks: m.github_link_event_failed_checks,
} satisfies Record<string, LinkEventSentence>;

export function getGithubLinkEventSentence(event: LinkEvent): LinkEventSentence {
  switch (event.kind) {
    case "review":
      return GITHUB_LINK_EVENT_SENTENCES[event.decision];
    case "statusChange":
      return GITHUB_LINK_EVENT_SENTENCES[event.newStatus];
    default:
      return GITHUB_LINK_EVENT_SENTENCES[event.kind];
  }
}
