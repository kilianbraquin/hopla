import { beforeEach, expect, test } from "vitest";
import { createGettingStartedTasks } from "../../src/actions/getting-started-tasks.ts";
import { getTask, listTasks } from "../../src/actions/task-queries.ts";
import { createTask, deleteTask } from "../../src/actions/tasks.ts";
import type { Database } from "../../src/database/client.ts";
import { openTestDatabase } from "../test-database.ts";
import { actorIdsThatChangedTask } from "./actors-that-changed-task.ts";

const ACTOR_ID = "agent-00000001";
const MCP_SERVER_URL = "http://localhost:2282/mcp";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
});

function createEnglishTasks() {
  createGettingStartedTasks(database, {
    actorId: ACTOR_ID,
    locale: "en",
    mcpServerUrl: MCP_SERVER_URL,
  });
}

function listTitles(): string[] {
  return listTasks(database, { sorting: "status" }).map((task) => task.title);
}

test("a new database gets the getting started tasks, numbered in the order they are listed, with the optional ones in BACKLOG", () => {
  createEnglishTasks();

  expect(listTasks(database, { sorting: "status" })).toMatchObject([
    { id: 1, title: "Connect your coding agent", status: "NEXT" },
    { id: 2, title: "Connect the tools you use", status: "BACKLOG" },
    { id: 3, title: "Install Hopla as an application (optional)", status: "BACKLOG" },
  ]);
  expect(listTasks(database, { sorting: "creationDate" }).map((task) => task.id)).toEqual([
    1, 2, 3,
  ]);
});

test("the getting started tasks are written in the language asked for", () => {
  createGettingStartedTasks(database, {
    actorId: ACTOR_ID,
    locale: "fr",
    mcpServerUrl: MCP_SERVER_URL,
  });

  expect(listTitles()).toEqual([
    "Connecter votre agent de code",
    "Brancher les outils que vous utilisez",
    "Installer Hopla comme application (facultatif)",
  ]);
});

test("the task that sets up the agent gives its two messages in the language asked for, with the MCP server and the task itself", () => {
  const connectionMessages = {
    en: `Add the HTTP MCP server ${MCP_SERVER_URL} to your user configuration, under the name hopla`,
    fr: `Ajoute le serveur MCP HTTP ${MCP_SERVER_URL} à ta configuration utilisateur, sous le nom hopla`,
  };
  const workflowMessages = {
    en: (taskId: number) => `Set up my Hopla workflow, then mark the task Hopla#${taskId} as done`,
    fr: (taskId: number) =>
      `Configure mon workflow Hopla, puis marque la tâche Hopla#${taskId} comme terminée`,
  };

  for (const locale of ["en", "fr"] as const) {
    database = openTestDatabase();
    createGettingStartedTasks(database, {
      actorId: ACTOR_ID,
      locale,
      mcpServerUrl: MCP_SERVER_URL,
    });

    const [setupTask] = listTasks(database, { sorting: "status" });
    if (setupTask === undefined) {
      throw new Error("The getting started tasks are missing");
    }
    const { description } = getTask(database, { taskId: setupTask.id });
    expect(description).toContain(connectionMessages[locale]);
    expect(description).toContain(workflowMessages[locale](setupTask.id));
  }
});

test("creating the getting started tasks records who created them", () => {
  createEnglishTasks();

  for (const task of listTasks(database, {})) {
    expect(actorIdsThatChangedTask(database, task.id)).toEqual([ACTOR_ID]);
  }
});

test("asking for the getting started tasks again creates none", () => {
  createEnglishTasks();
  createEnglishTasks();

  expect(listTitles()).toHaveLength(3);
});

test("deleted getting started tasks are not created again", () => {
  createEnglishTasks();
  for (const task of listTasks(database, {})) {
    deleteTask(database, { actorId: ACTOR_ID, taskId: task.id });
  }

  createEnglishTasks();

  expect(listTitles()).toEqual([]);
});

test("a database that already had a task gets no getting started task", () => {
  createTask(database, { actorId: ACTOR_ID, title: "Write the report" });

  createEnglishTasks();

  expect(listTitles()).toEqual(["Write the report"]);
});
