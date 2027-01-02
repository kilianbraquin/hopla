import type { LinkEvent } from "@/lib/api";
import { getLocale } from "@/paraglide/runtime.js";

const authorListFormat = new Intl.ListFormat(getLocale(), { type: "conjunction" });

export type LinkEventSentences = {
  // Missing when the sentence never tells who did it.
  withAuthors?: (inputs: { authors: string; count: number }) => string;
  withoutAuthor: () => string;
};

// The events told by the same sentences are told together, with all their authors.
export function describeLinkEvents(
  events: LinkEvent[],
  getSentences: (event: LinkEvent) => LinkEventSentences,
): string[] {
  return [...Map.groupBy(events, getSentences)].flatMap(
    ([{ withAuthors, withoutAuthor }, eventsToldTogether]) => {
      if (withAuthors === undefined) {
        return [withoutAuthor()];
      }
      const authorNames = new Set(eventsToldTogether.flatMap(({ author }) => author?.name ?? []));
      const hasUnknownAuthor = eventsToldTogether.some(({ author }) => author === null);
      return [
        ...(authorNames.size > 0
          ? [
              withAuthors({
                authors: authorListFormat.format(authorNames),
                count: authorNames.size,
              }),
            ]
          : []),
        ...(hasUnknownAuthor ? [withoutAuthor()] : []),
      ];
    },
  );
}
