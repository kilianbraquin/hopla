import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { LINK_OBSERVATION_KINDS, settings } from "../database/schema.ts";
import { requireProject } from "./lookups.ts";
import { idSchema, taskSortingSchema, workingDirectoryPathSchema } from "./schemas.ts";

const INTEGRATION_IDS = ["claude-code", "jira", "github"] as const;

export const integrationIdSchema = z.enum(INTEGRATION_IDS);

const taskDisplaySchema = z.strictObject({
  sorting: taskSortingSchema.exclude(["archivingDate"]),
});

const signalKindSchema = z.enum(LINK_OBSERVATION_KINDS);

// Jira tells no state of a continuous integration.
const jiraSignalKindSchema = signalKindSchema.exclude(["checks"]);

const githubSignalKindSchema = signalKindSchema;

function areDistinct(values: string[]): boolean {
  return new Set(values).size === values.length;
}

const settingsSchema = z.strictObject({
  enabledIntegrations: z.array(integrationIdSchema),
  enabledSignalKinds: z.strictObject({
    jira: z.array(jiraSignalKindSchema),
    github: z.array(githubSignalKindSchema),
  }),
  newSessionPrompt: z
    .string()
    .refine((prompt) => prompt.trim() !== "", "the prompt of a new session cannot be blank"),
  workingDirectoriesByProjectId: z.record(
    idSchema,
    z
      .array(workingDirectoryPathSchema)
      .refine(areDistinct, "the working directories of a project must be distinct"),
  ),
  taskDisplays: z.strictObject({
    tasks: taskDisplaySchema,
    project: taskDisplaySchema,
    tag: taskDisplaySchema,
  }),
});

// A setting stored before an integration or a view was added has no key for it.
const storedSettingsSchema = settingsSchema.partial().extend({
  enabledSignalKinds: settingsSchema.shape.enabledSignalKinds.partial().optional(),
  taskDisplays: settingsSchema.shape.taskDisplays.partial().optional(),
});

export type Settings = z.infer<typeof settingsSchema>;
export type IntegrationId = (typeof INTEGRATION_IDS)[number];

const DEFAULT_SETTINGS: Settings = {
  enabledIntegrations: [],
  enabledSignalKinds: {
    jira: [...jiraSignalKindSchema.options],
    github: [...githubSignalKindSchema.options],
  },
  newSessionPrompt: "{task}: ",
  workingDirectoriesByProjectId: {},
  taskDisplays: {
    tasks: { sorting: "status" },
    project: { sorting: "status" },
    tag: { sorting: "status" },
  },
};

export function getSettings(database: Database | Transaction): Settings {
  const storedSettings = storedSettingsSchema.parse(
    Object.fromEntries(
      database
        .select()
        .from(settings)
        .all()
        .map(({ key, value }) => [key, value]),
    ),
  );
  return {
    ...DEFAULT_SETTINGS,
    ...storedSettings,
    enabledSignalKinds: {
      ...DEFAULT_SETTINGS.enabledSignalKinds,
      ...storedSettings.enabledSignalKinds,
    },
    taskDisplays: { ...DEFAULT_SETTINGS.taskDisplays, ...storedSettings.taskDisplays },
  };
}

function writeSettings(transaction: Transaction, changedSettings: Partial<Settings>): void {
  for (const [key, value] of Object.entries(changedSettings)) {
    if (value === undefined) {
      continue;
    }
    transaction
      .insert(settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
      .run();
  }
}

export function removeProjectWorkingDirectories(transaction: Transaction, projectId: number): void {
  const { [projectId]: removedWorkingDirectories, ...workingDirectoriesByProjectId } =
    getSettings(transaction).workingDirectoriesByProjectId;
  if (removedWorkingDirectories === undefined) {
    return;
  }

  writeSettings(transaction, { workingDirectoriesByProjectId });
}

export const updateSettingsInput = settingsSchema.partial();

export function updateSettings(
  database: Database,
  input: z.input<typeof updateSettingsInput>,
): void {
  const changedSettings = updateSettingsInput.parse(input);

  database.transaction((transaction) => {
    for (const projectId of Object.keys(changedSettings.workingDirectoriesByProjectId ?? {})) {
      requireProject(transaction, Number(projectId));
    }
    writeSettings(transaction, changedSettings);
  });
}
