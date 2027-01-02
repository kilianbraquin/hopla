import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { followedLinks, linkEvents, links } from "../database/schema.ts";
import { findLinkActivityIntegrationId } from "../links/addresses.ts";
import { inJsonArray } from "./conditions.ts";
import { idSchema, type LinkEvent, linkEventSchema } from "./schemas.ts";
import { getSettings, type LinkActivityIntegrationId, type Settings } from "./settings.ts";

// An event whose kind is left out has no activity to enable: only its author can leave it out.
const LINK_ACTIVITY_OF_EVENT_KIND: {
  [Id in LinkActivityIntegrationId]: Partial<
    Record<LinkEvent["kind"], Settings["enabledLinkActivity"][Id][number]>
  >;
} = {
  jira: {
    comment: "comments",
    contentChange: "contentChanges",
    statusChange: "statusChanges",
  },
  github: {
    comment: "comments",
    commits: "commits",
    failedChecks: "failedChecks",
  },
};

function isLinkEventEnabled(
  { enabledLinkActivity, isBotActivityEnabled }: Settings,
  { url, event, isAuthorBot }: { url: string; event: LinkEvent; isAuthorBot: boolean },
): boolean {
  const integrationId = findLinkActivityIntegrationId(url);
  if (integrationId === null) {
    return false;
  }
  // A change of status matters to the task whoever made it, such as a bot that merges.
  const isDisabledBotActivity =
    isAuthorBot && !isBotActivityEnabled[integrationId] && event.kind !== "statusChange";
  if (isDisabledBotActivity) {
    return false;
  }
  const activity = LINK_ACTIVITY_OF_EVENT_KIND[integrationId][event.kind];
  const enabledActivities: string[] = enabledLinkActivity[integrationId];
  return activity === undefined || enabledActivities.includes(activity);
}

export type LinkEventSummary = LinkEvent & {
  id: number;
  author: LinkEventReading["author"];
  occurredAt: Date;
};

export function selectUnseenLinkEventsByLinkId(
  transaction: Transaction,
  linkIds: number[],
): Map<number, LinkEventSummary[]> {
  const settings = getSettings(transaction);
  const unseenEvents = transaction
    .select({
      id: linkEvents.id,
      linkId: linkEvents.linkId,
      url: links.url,
      event: linkEvents.event,
      authorName: linkEvents.authorName,
      isAuthorBot: linkEvents.isAuthorBot,
      occurredAt: linkEvents.occurredAt,
    })
    .from(linkEvents)
    .innerJoin(links, eq(links.id, linkEvents.linkId))
    .where(and(inJsonArray(linkEvents.linkId, linkIds), eq(linkEvents.seen, false)))
    .orderBy(asc(linkEvents.occurredAt), asc(linkEvents.id))
    .all()
    .filter((linkEvent) => isLinkEventEnabled(settings, linkEvent));

  return new Map(
    [...Map.groupBy(unseenEvents, ({ linkId }) => linkId)].map(([linkId, eventsOfLink]) => [
      linkId,
      eventsOfLink.map(({ id, event, authorName, isAuthorBot, occurredAt }) => ({
        id,
        ...event,
        author: authorName === null ? null : { name: authorName, isBot: isAuthorBot },
        occurredAt,
      })),
    ]),
  );
}

export const recordLinkEventsInput = z.strictObject({
  linkId: idSchema,
  followedSince: z.date(),
  lastReadPosition: z.string().nullable(),
  events: z.array(
    z.strictObject({
      externalId: z.string().min(1),
      event: linkEventSchema,
      author: z.strictObject({ name: z.string().min(1), isBot: z.boolean() }).nullable(),
      occurredAt: z.date(),
    }),
  ),
});

export type LinkReading = z.input<typeof recordLinkEventsInput>;

export type LinkEventReading = LinkReading["events"][number];

export function recordLinkEvents(
  database: Database,
  input: z.input<typeof recordLinkEventsInput>,
): void {
  const { linkId, followedSince, lastReadPosition, events } = recordLinkEventsInput.parse(input);

  database.transaction((transaction) => {
    // The wait may have ended or started again while the link was read: what was read is then
    // not what the task waits for.
    const followedLink = transaction
      .update(followedLinks)
      .set({ lastReadPosition })
      .where(and(eq(followedLinks.linkId, linkId), eq(followedLinks.followedSince, followedSince)))
      .returning({ linkId: followedLinks.linkId })
      .get();
    if (followedLink === undefined) {
      return;
    }

    for (const { externalId, event, author, occurredAt } of events) {
      transaction
        .insert(linkEvents)
        .values({
          linkId,
          externalId,
          event,
          authorName: author?.name ?? null,
          isAuthorBot: author?.isBot ?? false,
          occurredAt,
        })
        // An event that is read again stays seen.
        .onConflictDoNothing()
        .run();
    }
  });
}

export const updateLinkEventsInput = z.strictObject({
  ids: z.array(idSchema),
  seen: z.boolean(),
});

export function updateLinkEvents(
  database: Database,
  input: z.input<typeof updateLinkEventsInput>,
): void {
  const { ids, seen } = updateLinkEventsInput.parse(input);

  database.update(linkEvents).set({ seen }).where(inJsonArray(linkEvents.id, ids)).run();
}
