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

test("a new database gets the getting started tasks, the connection of the agent first and the optional ones in BACKLOG", () => {
  createEnglishTasks();

  expect(listTasks(database, { sorting: "status" })).toMatchObject([
    { title: "Connect your coding agent", status: "NEXT" },
    { title: "Choose how your agent tracks your work", status: "NEXT" },
    { title: "Enable Claude Code, Jira and GitHub", status: "BACKLOG" },
    { title: "Install Hopla as an application", status: "BACKLOG" },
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
    "Choisir comment votre agent suit votre travail",
    "Activer Claude Code, Jira et GitHub",
    "Installer Hopla comme application",
  ]);
});

test("the task that connects the agent names the MCP server and itself", () => {
  createEnglishTasks();

  const [connectionTask] = listTasks(database, { sorting: "status" });
  if (connectionTask === undefined) {
    throw new Error("The getting started tasks are missing");
  }
  const { description } = getTask(database, { taskId: connectionTask.id });
  expect(description).toContain(MCP_SERVER_URL);
  expect(description).toContain(`Hopla#${connectionTask.id}`);
});

test("the task that chooses the workflow gives the message to send in the language asked for", () => {
  const messages = { en: "Set up my Hopla workflow", fr: "Configure mon workflow Hopla" } as const;

  for (const locale of ["en", "fr"] as const) {
    database = openTestDatabase();
    createGettingStartedTasks(database, {
      actorId: ACTOR_ID,
      locale,
      mcpServerUrl: MCP_SERVER_URL,
    });

    const descriptions = listTasks(database, {}).map(
      (task) => getTask(database, { taskId: task.id }).description,
    );
    expect(descriptions).toContainEqual(expect.stringContaining(messages[locale]));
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

  expect(listTitles()).toHaveLength(4);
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
