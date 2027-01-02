import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { links } from "../database/schema.ts";
import { LinkAlreadyExistsError, LinkNotFoundError } from "./errors.ts";
import { followLinkIfAwaited, unfollowLink } from "./followed-links.ts";
import { requireActor, requireTask } from "./lookups.ts";
import { actorIdSchema, idSchema, linkUrlSchema, urlSchema } from "./schemas.ts";
import { recordTaskChange } from "./task-changes.ts";

function findLink(transaction: Transaction, taskId: number, url: string) {
  return transaction
    .select()
    .from(links)
    .where(and(eq(links.taskId, taskId), eq(links.url, url)))
    .get();
}

export function insertLink(
  transaction: Transaction,
  actorId: string,
  taskId: number,
  url: string,
): void {
  if (findLink(transaction, taskId, url) !== undefined) {
    return;
  }

  const link = transaction.insert(links).values({ taskId, url }).returning().get();
  followLinkIfAwaited(transaction, link);
  recordTaskChange(transaction, taskId, actorId);
}

const linkInput = z.strictObject({ actorId: actorIdSchema, taskId: idSchema, url: linkUrlSchema });

export const addLinkInput = linkInput;

export function addLink(database: Database, input: z.input<typeof addLinkInput>): void {
  const { actorId, taskId, url } = addLinkInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    insertLink(transaction, actorId, taskId, url);
  });
}

export const updateLinkInput = linkInput.extend({
  newUrl: urlSchema.describe("The URL that replaces the one of the link"),
});

export function updateLink(database: Database, input: z.input<typeof updateLinkInput>): void {
  const { actorId, taskId, url, newUrl } = updateLinkInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    const link = findLink(transaction, taskId, url);
    if (link === undefined) {
      throw new LinkNotFoundError(taskId, url);
    }
    if (newUrl === url) {
      return;
    }
    if (findLink(transaction, taskId, newUrl) !== undefined) {
      throw new LinkAlreadyExistsError(taskId, newUrl);
    }

    transaction.update(links).set({ url: newUrl }).where(eq(links.id, link.id)).run();
    unfollowLink(transaction, link.id);
    followLinkIfAwaited(transaction, { ...link, url: newUrl });
    recordTaskChange(transaction, taskId, actorId);
  });
}

export const removeLinkInput = linkInput;

export function removeLink(database: Database, input: z.input<typeof removeLinkInput>): void {
  const { actorId, taskId, url } = removeLinkInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireTask(transaction, taskId);
    const link = findLink(transaction, taskId, url);
    if (link === undefined) {
      throw new LinkNotFoundError(taskId, url);
    }

    transaction.delete(links).where(eq(links.id, link.id)).run();
    recordTaskChange(transaction, taskId, actorId);
  });
}
