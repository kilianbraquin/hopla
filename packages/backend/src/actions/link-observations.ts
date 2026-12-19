import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { LINK_OBSERVATION_KINDS, linkObservations, links, tasks } from "../database/schema.ts";
import { inJsonArray, isTaskActive } from "./conditions.ts";
import { idSchema } from "./schemas.ts";
import { getSettings, type Settings } from "./settings.ts";
import { selectTaskSummaries } from "./task-summaries.ts";

const linkStatusSchema = z.discriminatedUnion("service", [
  z.strictObject({
    service: z.literal("github"),
    status: z.enum(["draft", "reviewNeeded", "changesRequested", "approved", "merged", "closed"]),
  }),
  z.strictObject({
    service: z.literal("jira"),
    name: z.string().min(1),
    category: z.enum(["new", "indeterminate", "done", "undefined"]),
  }),
]);

/** @internal */
export type LinkStatus = z.infer<typeof linkStatusSchema>;

const linkCommentsSchema = z.strictObject({
  service: z.enum(["github", "jira"]),
  // A comment of someone else is answered once the user comments after it on the same page.
  latestUnansweredCommentAt: z.iso.datetime().nullable(),
});

/** @internal */
export type LinkComments = z.infer<typeof linkCommentsSchema>;

const linkChecksSchema = z.strictObject({
  service: z.literal("github"),
  // Null when the pull request has no check, or is merged or closed, where a failure blocks nothing.
  state: z.enum(["passing", "pending", "failing"]).nullable(),
});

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

function isSameValue(value: unknown, otherValue: unknown): boolean {
  return JSON.stringify(value) === JSON.stringify(otherValue);
}

function isLaterDate(date: string | null, otherDate: string | null): boolean {
  return date !== null && (otherDate === null || Date.parse(date) > Date.parse(otherDate));
}

// A value that tells nothing the user has not seen is seen at once: a deleted or an answered
// comment does not signal its link, nor checks that start again after each push.
function isWorthSignaling(values: ObservationValues): boolean {
  switch (values.kind) {
    case "status":
      return true;
    case "comments":
      return isLaterDate(
        values.value.latestUnansweredCommentAt,
        values.seenValue.latestUnansweredCommentAt,
      );
    case "checks":
      return values.value.state === "passing" || values.value.state === "failing";
  }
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
    const existingLinkIds = new Set(
      transaction
        .select({ id: links.id })
        .from(links)
        .where(
          inJsonArray(
            links.id,
            observations.map((observation) => observation.linkId),
          ),
        )
        .all()
        .map((link) => link.id),
    );

    for (const { linkId, kind, value } of observations) {
      // A link can be removed while its page is being read.
      if (!existingLinkIds.has(linkId)) {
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
          seenValue: isWorthSignaling(values) ? values.seenValue : value,
          changedAt: observedAt,
        })
        .where(isObservation)
        .run();
    }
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
      .map(({ taskId, kind, value, seenValue, ...signal }) => ({
        taskId,
        signal: { ...signal, ...observationValuesSchema.parse({ kind, value, seenValue }) },
      }))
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
        .set({
          seenValue: isWorthSignaling(values) ? values.seenValue : values.value,
        })
        .where(isObservation)
        .run();
    }
  });
}
