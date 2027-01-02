import type { LinkEvent } from "@/lib/api";
import { describeLinkEvents, type LinkEventSentence } from "@/lib/link-events";
import { m } from "@/paraglide/messages.js";

const CONTENT_CHANGE_SENTENCES = {
  title: m.jira_link_event_title_change,
  description: m.jira_link_event_description_change,
} satisfies Record<string, LinkEventSentence>;

function getJiraLinkEventSentence(event: LinkEvent): LinkEventSentence | null {
  switch (event.kind) {
    case "comment":
      return m.link_event_comment;
    case "contentChange":
      return CONTENT_CHANGE_SENTENCES[event.changedField];
    case "statusChange":
      return ({ authors }) => m.jira_link_event_status_change({ authors, status: event.newStatus });
    case "review":
    case "commits":
    case "failedChecks":
      return null;
  }
}

// The statuses that an issue has gone through before its last one no longer matter to its task.
function withoutEarlierStatusChanges(events: LinkEvent[]): LinkEvent[] {
  const lastStatusChange = events.findLast(({ kind }) => kind === "statusChange");
  return events.filter((event) => event.kind !== "statusChange" || event === lastStatusChange);
}

export function describeJiraLinkEvents(events: LinkEvent[]): string[] {
  return describeLinkEvents(withoutEarlierStatusChanges(events), getJiraLinkEventSentence);
}
