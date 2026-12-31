import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import {
  ActorNotFoundError,
  ProjectNotFoundError,
  WorkingDirectoryNotFoundError,
} from "../../src/actions/errors.ts";
import { createProject } from "../../src/actions/projects.ts";
import {
  addWorkingDirectories,
  getSettings,
  removeWorkingDirectory,
  type Settings,
  updateSettings,
} from "../../src/actions/settings.ts";
import type { Database } from "../../src/database/client.ts";
import { settings } from "../../src/database/schema.ts";
import { openTestDatabase } from "../test-database.ts";

const DEFAULT_SETTINGS: Settings = {
  enabledIntegrations: [],
  enabledSignalKinds: { jira: ["status", "comments"], github: ["status", "comments", "checks"] },
  enabledTaskSuggestionKinds: { jira: ["assignedIssues"], github: ["reviewRequestedPullRequests"] },
  newSessionPrompt: "{task}: ",
  workingDirectoriesByProjectId: {},
  taskDisplays: {
    tasks: { sorting: "status" },
    project: { sorting: "status" },
    tag: { sorting: "status" },
  },
  listedSubtaskStatuses: ["BACKLOG", "NEXT", "IN_PROGRESS"],
};

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

test("settings have their default values until they are changed", () => {
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("a changed setting is stored and the others keep their value", () => {
  updateSettings(database, { newSessionPrompt: "Resume {task}" });

  expect(getSettings(database)).toEqual({ ...DEFAULT_SETTINGS, newSessionPrompt: "Resume {task}" });
});

test("the prompt of a new session is stored as it is, its spaces included", () => {
  updateSettings(database, { newSessionPrompt: "Resume {task} " });

  expect(getSettings(database).newSessionPrompt).toBe("Resume {task} ");
});

test("a blank prompt of a new session is refused", () => {
  expect(() => updateSettings(database, { newSessionPrompt: " \n" })).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("a setting changed twice keeps its last value", () => {
  updateSettings(database, { newSessionPrompt: "Resume {task}" });
  updateSettings(database, { newSessionPrompt: "Continue {task}" });

  expect(getSettings(database).newSessionPrompt).toBe("Continue {task}");
  expect(database.select().from(settings).all()).toHaveLength(1);
});

test("the display of the task lists is stored for every view at once", () => {
  const taskDisplays: Settings["taskDisplays"] = {
    ...DEFAULT_SETTINGS.taskDisplays,
    project: { sorting: "title" },
  };

  updateSettings(database, { taskDisplays });

  expect(getSettings(database).taskDisplays).toEqual(taskDisplays);
});

test("a view missing from the stored displays has its default one", () => {
  database
    .insert(settings)
    .values({
      key: "taskDisplays",
      value: { tasks: { sorting: "title" }, project: { sorting: "creationDate" } },
    })
    .run();

  expect(getSettings(database).taskDisplays).toEqual({
    tasks: { sorting: "title" },
    project: { sorting: "creationDate" },
    tag: DEFAULT_SETTINGS.taskDisplays.tag,
  });
});

test("the display of a view cannot sort its tasks by archiving date", () => {
  expect(() =>
    updateSettings(database, {
      taskDisplays: { ...DEFAULT_SETTINGS.taskDisplays, tasks: { sorting: "archivingDate" } },
    } as object),
  ).toThrow(ZodError);
});

test("no subtask can be listed, and none by the status of an archived task", () => {
  updateSettings(database, { listedSubtaskStatuses: [] });

  expect(getSettings(database).listedSubtaskStatuses).toEqual([]);
  expect(() =>
    updateSettings(database, { listedSubtaskStatuses: ["IN_PROGRESS", "DONE"] } as object),
  ).toThrow(ZodError);
  expect(getSettings(database).listedSubtaskStatuses).toEqual([]);
});

test("an update without a setting changes nothing", () => {
  updateSettings(database, {});

  expect(database.select().from(settings).all()).toEqual([]);
});

test("an unknown setting is refused", () => {
  expect(() => updateSettings(database, { theme: "light" } as object)).toThrow(ZodError);
});

test("a value a setting cannot take is refused and nothing is stored", () => {
  expect(() =>
    updateSettings(database, {
      newSessionPrompt: "Resume {task}",
      taskDisplays: { tasks: { sorting: "priority" } },
    } as object),
  ).toThrow(ZodError);

  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the enabled integrations are stored as a whole", () => {
  updateSettings(database, { enabledIntegrations: ["claude-code", "jira"] });

  expect(getSettings(database).enabledIntegrations).toEqual(["claude-code", "jira"]);
});

test("an unknown integration is refused", () => {
  expect(() => updateSettings(database, { enabledIntegrations: ["linear"] } as object)).toThrow(
    ZodError,
  );
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the enabled signal kinds are stored for both integrations at once", () => {
  updateSettings(database, { enabledSignalKinds: { jira: ["status"], github: [] } });

  expect(getSettings(database).enabledSignalKinds).toEqual({ jira: ["status"], github: [] });
});

test("an integration missing from the stored signal kinds has its default ones", () => {
  database
    .insert(settings)
    .values({ key: "enabledSignalKinds", value: { jira: ["status"] } })
    .run();

  expect(getSettings(database).enabledSignalKinds).toEqual({
    jira: ["status"],
    github: DEFAULT_SETTINGS.enabledSignalKinds.github,
  });
});

test("an unknown signal kind is refused", () => {
  expect(() =>
    updateSettings(database, { enabledSignalKinds: { jira: ["labels"], github: [] } } as object),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the checks are refused as a signal kind of Jira, which tells no state of a continuous integration", () => {
  expect(() =>
    updateSettings(database, {
      enabledSignalKinds: { jira: ["checks"], github: [] },
    } as object),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the enabled kinds of task suggestions are stored for both integrations at once", () => {
  updateSettings(database, {
    enabledTaskSuggestionKinds: { jira: [], github: ["reviewRequestedPullRequests"] },
  });

  expect(getSettings(database).enabledTaskSuggestionKinds).toEqual({
    jira: [],
    github: ["reviewRequestedPullRequests"],
  });
});

test("an integration missing from the stored kinds of task suggestions has its default ones", () => {
  database
    .insert(settings)
    .values({ key: "enabledTaskSuggestionKinds", value: { jira: [] } })
    .run();

  expect(getSettings(database).enabledTaskSuggestionKinds).toEqual({
    jira: [],
    github: ["reviewRequestedPullRequests"],
  });
});

test("a kind of task suggestions that the integration does not make is refused", () => {
  expect(() =>
    updateSettings(database, {
      enabledTaskSuggestionKinds: { jira: ["reviewRequestedPullRequests"], github: [] },
    } as object),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the working directories of a project are stored in the order they are given, and leave the ones of the other projects as they are", () => {
  const billingId = createProject(database, { actorId: "agent-00000001", name: "billing" });
  const websiteId = createProject(database, { actorId: "agent-00000001", name: "website" });

  updateSettings(database, {
    workingDirectoriesByProjectId: {
      [websiteId]: ["/Users/me/website", "/Users/me/packages"],
      [billingId]: ["/Users/me/packages", "/Users/me/billing"],
    },
  });
  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [websiteId]: ["/Users/me/website", "/Users/me/packages"],
    [billingId]: ["/Users/me/packages", "/Users/me/billing"],
  });

  updateSettings(database, {
    workingDirectoriesByProjectId: { [billingId]: ["/Users/me/billing"] },
  });
  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [websiteId]: ["/Users/me/website", "/Users/me/packages"],
    [billingId]: ["/Users/me/billing"],
  });
});

test("a working directory loses its trailing slashes", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  updateSettings(database, {
    workingDirectoriesByProjectId: { [projectId]: ["/Users/me/billing//"] },
  });

  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [projectId]: ["/Users/me/billing"],
  });
});

test("a relative working directory is refused", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    updateSettings(database, { workingDirectoriesByProjectId: { [projectId]: ["billing"] } }),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("a project cannot have the same working directory twice", () => {
  const projectId = createProject(database, { actorId: "agent-00000001", name: "billing" });

  expect(() =>
    updateSettings(database, {
      workingDirectoriesByProjectId: { [projectId]: ["/Users/me/billing", "/Users/me/billing/"] },
    }),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("working directories are refused under a key that is not the id of a project", () => {
  expect(() =>
    updateSettings(database, {
      workingDirectoriesByProjectId: { billing: ["/Users/me/billing"] },
    } as object),
  ).toThrow(ZodError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("the working directories of a project that does not exist are refused and nothing is stored", () => {
  expect(() =>
    updateSettings(database, {
      newSessionPrompt: "Resume {task}",
      workingDirectoriesByProjectId: { 42: ["/Users/me/billing"] },
    }),
  ).toThrow(ProjectNotFoundError);
  expect(getSettings(database)).toEqual(DEFAULT_SETTINGS);
});

test("working directories are added after the ones of their project, without the ones it already has", () => {
  const actorId = "agent-00000001";
  const billingId = createProject(database, { actorId, name: "billing" });
  const websiteId = createProject(database, { actorId, name: "website" });
  addWorkingDirectories(database, {
    actorId,
    projectId: websiteId,
    workingDirectories: ["/Users/me/website"],
  });

  addWorkingDirectories(database, {
    actorId,
    projectId: billingId,
    workingDirectories: ["/Users/me/packages"],
  });
  addWorkingDirectories(database, {
    actorId,
    projectId: billingId,
    workingDirectories: ["/Users/me/billing", "/Users/me/packages/", "/Users/me/billing/"],
  });

  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [websiteId]: ["/Users/me/website"],
    [billingId]: ["/Users/me/packages", "/Users/me/billing"],
  });
});

test("adding the same working directories again changes nothing", () => {
  const actorId = "agent-00000001";
  const projectId = createProject(database, { actorId, name: "billing" });
  const input = {
    actorId,
    projectId,
    workingDirectories: ["/Users/me/billing", "/Users/me/packages"],
  };

  addWorkingDirectories(database, input);
  addWorkingDirectories(database, input);

  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [projectId]: ["/Users/me/billing", "/Users/me/packages"],
  });
});

test("adding no working directory is refused", () => {
  const actorId = "agent-00000001";
  const projectId = createProject(database, { actorId, name: "billing" });

  expect(() =>
    addWorkingDirectories(database, { actorId, projectId, workingDirectories: [] }),
  ).toThrow(ZodError);
});

test("a removed working directory leaves the other ones of its project in their order", () => {
  const actorId = "agent-00000001";
  const billingId = createProject(database, { actorId, name: "billing" });
  const websiteId = createProject(database, { actorId, name: "website" });
  updateSettings(database, {
    workingDirectoriesByProjectId: {
      [billingId]: ["/Users/me/packages", "/Users/me/billing", "/Users/me/tools"],
      [websiteId]: ["/Users/me/billing"],
    },
  });

  removeWorkingDirectory(database, {
    actorId,
    projectId: billingId,
    workingDirectory: "/Users/me/billing/",
  });

  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({
    [billingId]: ["/Users/me/packages", "/Users/me/tools"],
    [websiteId]: ["/Users/me/billing"],
  });
});

test("removing a working directory that the project does not have is refused", () => {
  const actorId = "agent-00000001";
  const projectId = createProject(database, { actorId, name: "billing" });

  expect(() =>
    removeWorkingDirectory(database, {
      actorId,
      projectId,
      workingDirectory: "/Users/me/billing",
    }),
  ).toThrow(WorkingDirectoryNotFoundError);
});

test("working directories are neither added nor removed by an unknown actor or for a project that does not exist", () => {
  const actorId = "agent-00000001";
  const projectId = createProject(database, { actorId, name: "billing" });
  const path = "/Users/me/billing";
  addWorkingDirectories(database, { actorId, projectId, workingDirectories: [path] });

  expect(() =>
    addWorkingDirectories(database, {
      actorId: "agent-unknown",
      projectId,
      workingDirectories: ["/Users/me/packages"],
    }),
  ).toThrow(ActorNotFoundError);
  expect(() =>
    removeWorkingDirectory(database, {
      actorId: "agent-unknown",
      projectId,
      workingDirectory: path,
    }),
  ).toThrow(ActorNotFoundError);
  expect(() =>
    addWorkingDirectories(database, { actorId, projectId: 42, workingDirectories: [path] }),
  ).toThrow(ProjectNotFoundError);
  expect(() =>
    removeWorkingDirectory(database, { actorId, projectId: 42, workingDirectory: path }),
  ).toThrow(ProjectNotFoundError);
  expect(getSettings(database).workingDirectoriesByProjectId).toEqual({ [projectId]: [path] });
});
