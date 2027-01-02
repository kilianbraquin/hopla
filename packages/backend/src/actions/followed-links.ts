import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { followedLinks, links } from "../database/schema.ts";
import { findLinkActivityIntegrationId } from "../links/addresses.ts";
import { inJsonArray } from "./conditions.ts";
import { isJiraConnectedToSiteOf } from "./jira-connection.ts";
import { type LinkEventSummary, selectUnseenLinkEventsByLinkId } from "./link-events.ts";
import { requireTask } from "./lookups.ts";
import { getSettings, integrationIdSchema, type LinkActivityIntegrationId } from "./settings.ts";

type Link = typeof links.$inferSelect;

// A link that no integration reads is followed too: one that learns to read it then knows since when
// the task waits.
function followLink(transaction: Transaction, linkId: number, followedSince: Date): void {
  transaction.insert(followedLinks).values({ linkId, followedSince }).run();
}

export function followLinkIfAwaited(transaction: Transaction, { id, taskId }: Link): void {
  const { waitingFor } = requireTask(transaction, taskId);
  if (waitingFor?.kind === "linkActivity") {
    followLink(transaction, id, new Date());
  }
}

export function followTaskLinks(
  transaction: Transaction,
  taskId: number,
  followedSince: Date,
): void {
  const taskLinks = transaction
    .select({ id: links.id })
    .from(links)
    .where(eq(links.taskId, taskId))
    .all();
  taskLinks.forEach(({ id }) => followLink(transaction, id, followedSince));
}

export function unfollowLink(transaction: Transaction, linkId: number): void {
  transaction.delete(followedLinks).where(eq(followedLinks.linkId, linkId)).run();
}

export function unfollowTaskLinks(transaction: Transaction, taskId: number): void {
  const linkIds = transaction.select({ id: links.id }).from(links).where(eq(links.taskId, taskId));
  transaction.delete(followedLinks).where(inArray(followedLinks.linkId, linkIds)).run();
}

// Whether an address that an integration reads is one of the site that it is connected to.
const CONNECTED_SITE_CHECKS: Record<
  LinkActivityIntegrationId,
  (transaction: Transaction, url: string) => boolean
> = {
  jira: isJiraConnectedToSiteOf,
  github: () => true,
};

export function isFollowableUrl(transaction: Transaction, url: string): boolean {
  const integrationId = findLinkActivityIntegrationId(url);
  return (
    integrationId !== null &&
    getSettings(transaction).enabledIntegrations.includes(integrationId) &&
    CONNECTED_SITE_CHECKS[integrationId](transaction, url)
  );
}

export type FollowedLinkSummary = { url: string; events: LinkEventSummary[] };

export function selectFollowedLinksByTaskId(
  transaction: Transaction,
  taskIds: number[],
): Map<number, FollowedLinkSummary[]> {
  const followedLinksOfTasks = transaction
    .select({ taskId: links.taskId, linkId: links.id, url: links.url })
    .from(followedLinks)
    .innerJoin(links, eq(links.id, followedLinks.linkId))
    .where(inJsonArray(links.taskId, taskIds))
    .orderBy(asc(links.id))
    .all()
    .filter(({ url }) => isFollowableUrl(transaction, url));
  const eventsByLinkId = selectUnseenLinkEventsByLinkId(
    transaction,
    followedLinksOfTasks.map(({ linkId }) => linkId),
  );

  return new Map(
    [...Map.groupBy(followedLinksOfTasks, ({ taskId }) => taskId)].map(
      ([taskId, followedLinksOfTask]) => [
        taskId,
        followedLinksOfTask.map(({ linkId, url }) => ({
          url,
          events: eventsByLinkId.get(linkId) ?? [],
        })),
      ],
    ),
  );
}

export const listFollowedLinksInput = z.strictObject({
  integrationId: integrationIdSchema,
});

export function listFollowedLinks(
  database: Database,
  input: z.input<typeof listFollowedLinksInput>,
) {
  const { integrationId } = listFollowedLinksInput.parse(input);

  return database
    .select({
      linkId: followedLinks.linkId,
      url: links.url,
      followedSince: followedLinks.followedSince,
      lastReadPosition: followedLinks.lastReadPosition,
    })
    .from(followedLinks)
    .innerJoin(links, eq(links.id, followedLinks.linkId))
    .orderBy(asc(links.id))
    .all()
    .filter(({ url }) => findLinkActivityIntegrationId(url) === integrationId);
}
