import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { ACTIVE_TASK_STATUSES, LINK_OBSERVATION_KINDS, settings } from "../database/schema.ts";
import { WorkingDirectoryNotFoundError } from "./errors.ts";
import { requireActor, requireProject } from "./lookups.ts";
import {
  actorIdSchema,
  idSchema,
  taskSortingSchema,
  workingDirectoryPathSchema,
} from "./schemas.ts";

const INTEGRATION_IDS = ["claude-code", "jira", "github"] as const;

export const integrationIdSchema = z.enum(INTEGRATION_IDS);

const taskDisplaySchema = z.strictObject({
  sorting: taskSortingSchema.exclude(["archivingDate"]),
});

const signalKindSchema = z.enum(LINK_OBSERVATION_KINDS);

// Jira tells no state of a continuous integration.
const jiraSignalKindSchema = signalKindSchema.exclude(["checks"]);

const githubSignalKindSchema = signalKindSchema;

const jiraTaskSuggestionKindSchema = z.enum(["assignedIssues"]);

const githubTaskSuggestionKindSchema = z.enum(["reviewRequestedPullRequests"]);

function areDistinct(values: string[]): boolean {
  return new Set(values).size === values.length;
}

const settingsSchema = z.strictObject({
  enabledIntegrations: z.array(integrationIdSchema),
  enabledSignalKinds: z.strictObject({
    jira: z.array(jiraSignalKindSchema),
    github: z.array(githubSignalKindSchema),
  }),
  enabledTaskSuggestionKinds: z.strictObject({
    jira: z.array(jiraTaskSuggestionKindSchema),
    github: z.array(githubTaskSuggestionKindSchema),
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
  listedSubtaskStatuses: z.array(z.enum(ACTIVE_TASK_STATUSES)),
});

export type Settings = z.infer<typeof settingsSchema>;
export type IntegrationId = (typeof INTEGRATION_IDS)[number];

const DEFAULT_SETTINGS: Settings = {
  enabledIntegrations: [],
  enabledSignalKinds: {
    jira: [...jiraSignalKindSchema.options],
    github: [...githubSignalKindSchema.options],
  },
  enabledTaskSuggestionKinds: {
    jira: [...jiraTaskSuggestionKindSchema.options],
    github: [...githubTaskSuggestionKindSchema.options],
  },
  newSessionPrompt: "{task}: ",
  workingDirectoriesByProjectId: {},
  taskDisplays: {
    tasks: { sorting: "status" },
    project: { sorting: "status" },
    tag: { sorting: "status" },
  },
  listedSubtaskStatuses: [...ACTIVE_TASK_STATUSES],
};

// A setting stored before an integration or a view was added has no key for it.
const storedSettingsSchema = settingsSchema.extend({
  enabledSignalKinds: settingsSchema.shape.enabledSignalKinds
    .partial()
    .transform((stored) => ({ ...DEFAULT_SETTINGS.enabledSignalKinds, ...stored })),
  enabledTaskSuggestionKinds: settingsSchema.shape.enabledTaskSuggestionKinds
    .partial()
    .transform((stored) => ({ ...DEFAULT_SETTINGS.enabledTaskSuggestionKinds, ...stored })),
  taskDisplays: settingsSchema.shape.taskDisplays
    .partial()
    .transform((stored) => ({ ...DEFAULT_SETTINGS.taskDisplays, ...stored })),
});

export function getSettings(database: Database | Transaction): Settings {
  const storedSettings = Object.fromEntries(
    database
      .select()
      .from(settings)
      .all()
      .map(({ key, value }) => [key, value]),
  );
  return storedSettingsSchema.parse({ ...DEFAULT_SETTINGS, ...storedSettings });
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

function readProjectWorkingDirectories(transaction: Transaction, projectId: number): string[] {
  return getSettings(transaction).workingDirectoriesByProjectId[projectId] ?? [];
}

function writeProjectWorkingDirectories(
  transaction: Transaction,
  projectId: number,
  workingDirectories: string[],
): void {
  const { workingDirectoriesByProjectId } = getSettings(transaction);
  writeSettings(transaction, {
    workingDirectoriesByProjectId: {
      ...workingDirectoriesByProjectId,
      [projectId]: workingDirectories,
    },
  });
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
  const { workingDirectoriesByProjectId = {}, ...changedSettings } =
    updateSettingsInput.parse(input);

  database.transaction((transaction) => {
    // An agent may have changed the working directories of the other projects since the client read
    // them.
    for (const [key, workingDirectories] of Object.entries(workingDirectoriesByProjectId)) {
      const projectId = Number(key);
      requireProject(transaction, projectId);
      writeProjectWorkingDirectories(transaction, projectId, workingDirectories);
    }
    writeSettings(transaction, changedSettings);
  });
}

export const addWorkingDirectoriesInput = z.strictObject({
  actorId: actorIdSchema,
  projectId: idSchema,
  workingDirectories: z.array(workingDirectoryPathSchema).min(1),
});

export function addWorkingDirectories(
  database: Database,
  input: z.input<typeof addWorkingDirectoriesInput>,
): void {
  const { actorId, projectId, workingDirectories } = addWorkingDirectoriesInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireProject(transaction, projectId);
    const currentWorkingDirectories = readProjectWorkingDirectories(transaction, projectId);
    const updatedWorkingDirectories = [
      ...new Set([...currentWorkingDirectories, ...workingDirectories]),
    ];
    if (updatedWorkingDirectories.length === currentWorkingDirectories.length) {
      return;
    }

    writeProjectWorkingDirectories(transaction, projectId, updatedWorkingDirectories);
  });
}

export const removeWorkingDirectoryInput = z.strictObject({
  actorId: actorIdSchema,
  projectId: idSchema,
  workingDirectory: workingDirectoryPathSchema,
});

export function removeWorkingDirectory(
  database: Database,
  input: z.input<typeof removeWorkingDirectoryInput>,
): void {
  const { actorId, projectId, workingDirectory } = removeWorkingDirectoryInput.parse(input);

  database.transaction((transaction) => {
    requireActor(transaction, actorId);
    requireProject(transaction, projectId);
    const currentWorkingDirectories = readProjectWorkingDirectories(transaction, projectId);
    if (!currentWorkingDirectories.includes(workingDirectory)) {
      throw new WorkingDirectoryNotFoundError(projectId, workingDirectory);
    }

    writeProjectWorkingDirectories(
      transaction,
      projectId,
      currentWorkingDirectories.filter((path) => path !== workingDirectory),
    );
  });
}
