import { findLinkActivityIntegrationId } from "@hopla/backend/link-addresses";
import type { LinkEvent } from "@/lib/api";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

export function useFollowableUrls(urls: string[]): string[] {
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  return urls.filter((url) => {
    const integrationId = findLinkActivityIntegrationId(url);
    return integrationId !== null && enabledIntegrationIds.includes(integrationId);
  });
}

const authorListFormat = new Intl.ListFormat(getLocale(), { type: "conjunction" });

export type LinkEventSentence = (inputs: { authors: string; count: number }) => string;

function listAuthors(events: LinkEvent[]): string[] {
  const names = [...new Set(events.flatMap(({ author }) => author?.name ?? []))];
  if (events.every(({ author }) => author !== null)) {
    return names;
  }
  return names.length === 0
    ? [m.link_event_unknown_author()]
    : [...names, m.link_event_other_unknown_author()];
}

// A sentence takes the place of its last event, so that a pull request approved between two requests
// for changes does not read as approved. An event that its integration never makes has none.
export function describeLinkEvents(
  events: LinkEvent[],
  getSentence: (event: LinkEvent) => LinkEventSentence | null,
): string[] {
  return [...Map.groupBy(events.toReversed(), getSentence)]
    .toReversed()
    .flatMap(([tellSentence, eventsToldTogether]) => {
      if (tellSentence === null) {
        return [];
      }
      const authors = listAuthors(eventsToldTogether.toReversed());
      return tellSentence({ authors: authorListFormat.format(authors), count: authors.length });
    });
}
