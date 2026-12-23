import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { LINK_OBSERVATION_KINDS, linkObservations, links, tasks } from "../database/schema.ts";
import {
  isMergedOrClosed,
  linkChecksSchema,
  linkCommentsSchema,
  linkFinishedChecksSchema,
  linkStatusSchema,
} from "../integrations/link-observation-schemas.ts";
import { canonicalAddressOf } from "../links/addresses.ts";
import { inJsonArray, isTaskActive } from "./conditions.ts";
import { idSchema, urlSchema } from "./schemas.ts";
import { getSettings, type Settings } from "./settings.ts";
import { moveTaskModificationDate } from "./task-changes.ts";
import { selectTaskSummaries } from "./task-summaries.ts";

export type LinkStatus = z.infer<typeof linkStatusSchema>;

/** @internal */
export type LinkComments = z.infer<typeof linkCommentsSchema>;

/** @internal */
export type LinkChecks = z.infer<typeof linkChecksSchema>;

const linkObservationKindSchema = z.enum(LINK_OBSERVATION_KINDS);

const linkObservationValueSchema = z.union([
  linkStatusSchema,
  linkCommentsSchema,
  linkChecksSchema,
]);

const LINK_OBSERVATION_VALUE_SCHEMAS = {
  status: linkStatusSchema,
  comments: linkCommentsSchema,
  checks: linkChecksSchema,
} satisfies Record<z.infer<typeof linkObservationKindSchema>, z.ZodType>;

const observationValuesSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("status"),
    value: linkStatusSchema,
    seenValue: linkStatusSchema,
  }),
  z.strictObject({
    kind: z.literal("comments"),
    value: linkCommentsSchema,
    seenValue: linkCommentsSchema,
  }),
  z.strictObject({
    kind: z.literal("checks"),
    value: linkChecksSchema,
    seenValue: linkChecksSchema,
  }),
]);

type ObservationValues = z.infer<typeof observationValuesSchema>;

type LinkFinishedChecks = z.infer<typeof linkFinishedChecksSchema>;

type SignalValues =
  | Exclude<ObservationValues, { kind: "checks" }>
  | { kind: "checks"; value: LinkFinishedChecks; seenValue: LinkFinishedChecks };

function isSameValue(value: unknown, otherValue: unknown): boolean {
  return JSON.stringify(value) === JSON.stringify(otherValue);
}

function isLaterDate(date: string | null, otherDate: string | null): boolean {
  return date !== null && (otherDate === null || Date.parse(date) > Date.parse(otherDate));
}

function areChecksFinished(checks: LinkChecks): checks is LinkFinishedChecks {
  return linkFinishedChecksSchema.safeParse(checks).success;
}

// A value that tells nothing the user has not seen is seen at once: a deleted or an answered
// comment does not signal its link. Checks that run leave the result last seen as it is, which the
// next one is compared with.
function isSeenValueKept(values: ObservationValues): boolean {
  switch (values.kind) {
    case "status":
      return true;
    case "checks":
      return areChecksFinished(values.seenValue);
    case "comments":
      return isLaterDate(
        values.value.latestUnansweredCommentAt,
        values.seenValue.latestUnansweredCommentAt,
      );
  }
}

function isSignal(values: ObservationValues): values is SignalValues {
  return (
    isSeenValueKept(values) &&
    !isSameValue(values.value, values.seenValue) &&
    (values.kind !== "checks" || areChecksFinished(values.value))
  );
}

function isSignalEnabled(
  { enabledIntegrations, enabledSignalKinds }: Settings,
  signal: Pick<ObservationValues, "kind" | "value">,
): boolean {
  return (
    enabledIntegrations.includes(signal.value.service) &&
    enabledSignalKinds[signal.value.service].some((kind) => kind === signal.kind)
  );
}

export function listActiveTaskLinks(database: Database) {
  return database
    .select({ id: links.id, url: links.url })
    .from(links)
    .innerJoin(tasks, eq(tasks.id, links.taskId))
    .where(isTaskActive)
    .orderBy(links.id)
    .all();
}

// The synchronization no longer reads the links of an archived task: the values it observed last
// are the ones the link had when its task was archived.
function selectLinkObservationValues(
  transaction: Transaction,
  taskId: number,
  kind: ObservationValues["kind"],
) {
  return transaction
    .select({ url: links.url, value: linkObservations.value })
    .from(linkObservations)
    .innerJoin(links, eq(links.id, linkObservations.linkId))
    .innerJoin(tasks, eq(tasks.id, links.taskId))
    .where(and(eq(links.taskId, taskId), eq(linkObservations.kind, kind), isTaskActive))
    .orderBy(links.id)
    .all();
}

export function selectLinkStatuses(transaction: Transaction, taskId: number) {
  const { enabledIntegrations } = getSettings(transaction);
  return selectLinkObservationValues(transaction, taskId, "status")
    .map(({ url, value }) => ({ url, status: linkStatusSchema.parse(value) }))
    .filter(({ status }) => enabledIntegrations.includes(status.service));
}

// The synchronization keeps the checks it observed last of a pull request once it is merged or
// closed, where they block nothing any longer.
export function selectLinkChecks(transaction: Transaction, taskId: number) {
  const { enabledIntegrations } = getSettings(transaction);
  const mergedOrClosedUrls = selectLinkStatuses(transaction, taskId)
    .filter(({ status }) => isMergedOrClosed(status))
    .map(({ url }) => url);
  return selectLinkObservationValues(transaction, taskId, "checks")
    .map(({ url, value }) => ({ url, checks: linkChecksSchema.parse(value) }))
    .filter(
      ({ url, checks }) =>
        enabledIntegrations.includes(checks.service) && !mergedOrClosedUrls.includes(url),
    );
}

export const recordLinkObservationsInput = z.strictObject({
  observations: z.array(
    z.discriminatedUnion("kind", [
      z.strictObject({ linkId: idSchema, kind: z.literal("status"), value: linkStatusSchema }),
      z.strictObject({ linkId: idSchema, kind: z.literal("comments"), value: linkCommentsSchema }),
      z.strictObject({ linkId: idSchema, kind: z.literal("checks"), value: linkChecksSchema }),
    ]),
  ),
});

export type LinkObservation = z.input<typeof recordLinkObservationsInput>["observations"][number];

export function recordLinkObservations(
  database: Database,
  input: z.input<typeof recordLinkObservationsInput>,
): void {
  const { observations } = recordLinkObservationsInput.parse(input);

  database.transaction((transaction) => {
    const observedAt = new Date();
    const settings = getSettings(transaction);
    const activeTaskIdsByLinkId = new Map(
      transaction
        .select({ id: links.id, taskId: links.taskId })
        .from(links)
        .innerJoin(tasks, eq(tasks.id, links.taskId))
        .where(
          and(
            inJsonArray(
              links.id,
              observations.map((observation) => observation.linkId),
            ),
            isTaskActive,
          ),
        )
        .all()
        .map((link) => [link.id, link.taskId]),
    );

    for (const { linkId, kind, value } of observations) {
      const taskId = activeTaskIdsByLinkId.get(linkId);
      // A link can be removed, or its task archived, while its page is being read.
      if (taskId === undefined) {
        continue;
      }
      const isObservation = and(
        eq(linkObservations.linkId, linkId),
        eq(linkObservations.kind, kind),
      );
      const storedObservation = transaction
        .select()
        .from(linkObservations)
        .where(isObservation)
        .get();
      if (storedObservation === undefined) {
        // A link observed for the first time has nothing new to tell.
        transaction
          .insert(linkObservations)
          .values({ linkId, kind, value, seenValue: value, changedAt: observedAt })
          .run();
        continue;
      }
      if (isSameValue(storedObservation.value, value)) {
        continue;
      }
      const values = observationValuesSchema.parse({
        kind,
        value,
        seenValue: storedObservation.seenValue,
      });
      transaction
        .update(linkObservations)
        .set({
          value,
          seenValue: isSeenValueKept(values) ? values.seenValue : value,
          changedAt: observedAt,
        })
        .where(isObservation)
        .run();

      if (isSignal(values) && isSignalEnabled(settings, values)) {
        // A signaled task goes up the lists sorted by their latest modification.
        moveTaskModificationDate(transaction, taskId, observedAt);
      }
    }
  });
}

export const recordLinkObservationsOfPageInput = z.strictObject({
  url: urlSchema,
  status: linkStatusSchema,
});

export function recordLinkObservationsOfPage(
  database: Database,
  input: z.input<typeof recordLinkObservationsOfPageInput>,
): void {
  const { url, status } = recordLinkObservationsOfPageInput.parse(input);
  const canonicalAddress = canonicalAddressOf(url);

  recordLinkObservations(database, {
    observations: listActiveTaskLinks(database)
      .filter((link) => canonicalAddressOf(link.url) === canonicalAddress)
      .map((link) => ({ linkId: link.id, kind: "status", value: status })),
  });
}

export function listSignaledTasks(database: Database) {
  return database.transaction((transaction) => {
    const settings = getSettings(transaction);
    const signals = transaction
      .select({
        taskId: links.taskId,
        linkId: linkObservations.linkId,
        url: links.url,
        kind: linkObservations.kind,
        value: linkObservations.value,
        seenValue: linkObservations.seenValue,
        changedAt: linkObservations.changedAt,
      })
      .from(linkObservations)
      .innerJoin(links, eq(links.id, linkObservations.linkId))
      .innerJoin(tasks, eq(tasks.id, links.taskId))
      .where(and(ne(linkObservations.value, linkObservations.seenValue), isTaskActive))
      .orderBy(sql`${linkObservations.changedAt} desc`, links.id)
      .all()
      .flatMap(({ taskId, kind, value, seenValue, ...observation }) => {
        const values = observationValuesSchema.parse({ kind, value, seenValue });
        return isSignal(values) ? [{ taskId, signal: { ...observation, ...values } }] : [];
      })
      .filter(({ signal }) => isSignalEnabled(settings, signal));

    const signalsByTaskId = Map.groupBy(signals, ({ taskId }) => taskId);
    const signaledTaskIds = [...signalsByTaskId.keys()];
    const taskSummariesById = new Map(
      selectTaskSummaries(transaction, inJsonArray(tasks.id, signaledTaskIds)).map((task) => [
        task.id,
        task,
      ]),
    );

    // The tasks follow their signals: the one whose link changed last comes first.
    return signaledTaskIds.flatMap((taskId) => {
      const task = taskSummariesById.get(taskId);
      const taskSignals = signalsByTaskId.get(taskId);
      return task === undefined || taskSignals === undefined
        ? []
        : [{ ...task, signals: taskSignals.map(({ signal }) => signal) }];
    });
  });
}

export const updateLinkObservationSeenValuesInput = z.strictObject({
  observations: z.array(
    z
      .strictObject({
        linkId: idSchema,
        kind: linkObservationKindSchema,
        seenValue: linkObservationValueSchema,
      })
      .refine(
        ({ kind, seenValue }) => LINK_OBSERVATION_VALUE_SCHEMAS[kind].safeParse(seenValue).success,
        { message: "The seen value is not one of its kind", path: ["seenValue"] },
      ),
  ),
});

export function updateLinkObservationSeenValues(
  database: Database,
  input: z.input<typeof updateLinkObservationSeenValuesInput>,
): void {
  const { observations } = updateLinkObservationSeenValuesInput.parse(input);

  database.transaction((transaction) => {
    for (const { linkId, kind, seenValue } of observations) {
      const isObservation = and(
        eq(linkObservations.linkId, linkId),
        eq(linkObservations.kind, kind),
      );
      const storedObservation = transaction
        .select({ value: linkObservations.value })
        .from(linkObservations)
        .where(isObservation)
        .get();
      if (storedObservation === undefined) {
        continue;
      }
      const values = observationValuesSchema.parse({
        kind,
        value: storedObservation.value,
        seenValue,
      });
      // An inbox read before the last synchronization gives comments later than the stored ones.
      transaction
        .update(linkObservations)
        .set({ seenValue: isSeenValueKept(values) ? values.seenValue : values.value })
        .where(isObservation)
        .run();
    }
  });
}
