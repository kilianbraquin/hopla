import type { LinkEvent } from "@/lib/api";
import type { LinkEventSentences } from "@/lib/link-events";
import { m } from "@/paraglide/messages.js";

const GITHUB_LINK_EVENT_SENTENCES = {
  comment: {
    withAuthors: m.link_event_comment,
    withoutAuthor: m.link_event_comment_without_author,
  },
  approved: {
    withAuthors: m.github_link_event_approval,
    withoutAuthor: m.github_link_event_approval_without_author,
  },
  changesRequested: {
    withAuthors: m.github_link_event_changes_request,
    withoutAuthor: m.github_link_event_changes_request_without_author,
  },
  commits: {
    withAuthors: m.github_link_event_commits,
    withoutAuthor: m.github_link_event_commits_without_author,
  },
  merged: {
    withAuthors: m.github_link_event_merge,
    withoutAuthor: m.github_link_event_merge_without_author,
  },
  closed: { withoutAuthor: m.github_link_event_closing },
  failedChecks: { withoutAuthor: m.github_link_event_failed_checks },
} satisfies Record<string, LinkEventSentences>;

export function getGithubLinkEventSentences(event: LinkEvent): LinkEventSentences {
  switch (event.kind) {
    case "review":
      return GITHUB_LINK_EVENT_SENTENCES[event.decision];
    case "statusChange":
      return GITHUB_LINK_EVENT_SENTENCES[event.newStatus];
    default:
      return GITHUB_LINK_EVENT_SENTENCES[event.kind];
  }
}
