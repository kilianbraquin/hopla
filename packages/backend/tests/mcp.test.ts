import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { getTask, listTasks } from "../src/actions/task-queries.ts";
import { createTask } from "../src/actions/tasks.ts";
import { createApp } from "../src/app.ts";
import type { Database } from "../src/database/client.ts";
import { openTestDatabase } from "./test-database.ts";

const MCP_URL = new URL("http://127.0.0.1:2282/mcp");

let database: Database;
let client: Client;

async function call(name: string, input: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: input });
  const [content] = result.content;
  if (content === undefined || content.type !== "text") {
    throw new Error(`Tool ${name} returned no text`);
  }
  return { text: content.text, isError: result.isError === true };
}

async function callForJson(name: string, input: Record<string, unknown>): Promise<unknown> {
  const { text, isError } = await call(name, input);
  if (isError) {
    throw new Error(`Tool ${name} failed: ${text}`);
  }
  return JSON.parse(text);
}

beforeEach(async () => {
  database = openTestDatabase();
  const app = createApp(database);
  const transport = new StreamableHTTPClientTransport(MCP_URL, {
    fetch: async (url, init) => {
      const request = new Request(url, init);
      request.headers.set("host", MCP_URL.host);
      return app.fetch(request);
    },
  });
  client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(transport);
});

afterEach(async () => {
  await client.close();
});

test("the server exposes every action as a tool and gives its instructions", async () => {
  const { tools } = await client.listTools();

  expect(tools.map((tool) => tool.name).toSorted()).toEqual([
    "addLink",
    "addSubtasks",
    "assignProject",
    "assignTag",
    "checkSubtask",
    "createActorId",
    "createProject",
    "createTag",
    "createTask",
    "findTasks",
    "getTask",
    "listProjects",
    "listTags",
    "listTasks",
    "moveSubtask",
    "removeLink",
    "removeSubtask",
    "renameSubtask",
    "renameTag",
    "unassignProject",
    "unassignTag",
    "uncheckSubtask",
    "updateLink",
    "updateProject",
    "updateTask",
  ]);
  expect(client.getInstructions()).toContain("createActorId");
});

test("getTask takes the actor that reads the task", async () => {
  const { tools } = await client.listTools();

  expect(tools.find((tool) => tool.name === "getTask")?.inputSchema.required).toEqual([
    "actorId",
    "taskId",
  ]);
});

test("every tool declares its four hints, so that none is taken for destructive or open to the outside by default", async () => {
  const { tools } = await client.listTools();

  for (const tool of tools) {
    expect(Object.keys(tool.annotations ?? {}).toSorted(), tool.name).toEqual([
      "destructiveHint",
      "idempotentHint",
      "openWorldHint",
      "readOnlyHint",
    ]);
  }
});

test("reads are marked read-only, the writes that can be replayed idempotent and the ones that lose what was stored destructive", async () => {
  const { tools } = await client.listTools();
  const namesOfToolsWith = (
    hint: "readOnlyHint" | "idempotentHint" | "destructiveHint" | "openWorldHint",
  ) =>
    tools
      .filter((tool) => tool.annotations?.[hint] === true)
      .map((tool) => tool.name)
      .toSorted();

  expect(namesOfToolsWith("readOnlyHint")).toEqual([
    "findTasks",
    "getTask",
    "listProjects",
    "listTags",
    "listTasks",
  ]);
  expect(namesOfToolsWith("idempotentHint")).toEqual([
    "addLink",
    "assignProject",
    "assignTag",
    "checkSubtask",
    "moveSubtask",
    "renameSubtask",
    "renameTag",
    "unassignProject",
    "unassignTag",
    "uncheckSubtask",
    "updateProject",
    "updateTask",
  ]);
  expect(namesOfToolsWith("destructiveHint")).toEqual([
    "assignProject",
    "removeLink",
    "removeSubtask",
    "renameSubtask",
    "renameTag",
    "unassignProject",
    "updateLink",
    "updateProject",
    "updateTask",
  ]);
  expect(namesOfToolsWith("openWorldHint")).toEqual([]);
});

test("the fields of the write tools say what they hold", async () => {
  const { tools } = await client.listTools();
  const fieldSchema = (toolName: string, field: string) =>
    JSON.stringify(tools.find((tool) => tool.name === toolName)?.inputSchema.properties?.[field]);

  for (const toolName of ["createTask", "updateTask"]) {
    expect(fieldSchema(toolName, "title")).toContain("the outcome it aims at");
    expect(fieldSchema(toolName, "description")).toContain("What the task must achieve");
    expect(fieldSchema(toolName, "description")).toContain("A task written as Hopla#22");
    expect(fieldSchema(toolName, "status")).toContain("a review, an answer, a release");
  }
  const linkPurpose = "one of its web pages";
  expect(fieldSchema("createTask", "links")).toContain(linkPurpose);
  expect(fieldSchema("addLink", "url")).toContain(linkPurpose);
  const subtaskPurpose = "an action that takes the task to its delivery";
  expect(fieldSchema("createTask", "subtasks")).toContain(subtaskPurpose);
  expect(fieldSchema("addSubtasks", "titles")).toContain(subtaskPurpose);
  expect(fieldSchema("renameSubtask", "title")).toContain(subtaskPurpose);
  for (const toolName of ["createTag", "renameTag"]) {
    expect(fieldSchema(toolName, "name")).toContain("which no other tag carries");
  }
  for (const toolName of ["createProject", "updateProject"]) {
    expect(fieldSchema(toolName, "description")).toContain("What the project covers");
  }
});

test("the instructions give the pages of the application on the origin the session reached", () => {
  const instructions = client.getInstructions();

  expect(instructions).toContain("http://127.0.0.1:2282/tasks/<id>");
  expect(instructions).toContain("http://127.0.0.1:2282/projects/<id>");
});

test("the instructions fit in what Claude Code keeps of the instructions of a server", () => {
  const claudeCodeInstructionsLimit = 4096;

  expect(client.getInstructions()?.length).toBeLessThanOrEqual(claudeCodeInstructionsLimit);
});

test("the setup-workflow prompt is the only prompt, and a message of the user that names the file the workflow is written to", async () => {
  const { prompts } = await client.listPrompts();
  const { messages } = await client.getPrompt({ name: "setup-workflow" });

  expect(prompts.map((prompt) => prompt.name)).toEqual(["setup-workflow"]);
  expect(messages).toEqual([
    {
      role: "user",
      content: { type: "text", text: expect.stringContaining("~/.claude/rules/hopla.md") },
    },
  ]);
});

test("a session creates and updates a task, and a later session resumes it from its subtasks", async () => {
  const created = await callForJson("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    links: ["https://acme.atlassian.net/browse/PROJ-42"],
    status: "IN_PROGRESS",
  });
  expect(created).toEqual({ taskId: 1, subtasks: [] });
  await call("updateTask", {
    actorId: "agent-11111111",
    taskId: 1,
    description: "Sign in from a link sent by email.",
  });
  await call("addSubtasks", {
    actorId: "agent-11111111",
    taskId: 1,
    titles: ["Expire the tokens after 15 minutes"],
  });

  const found = await callForJson("findTasks", { query: "proj-42" });
  expect(found).toMatchObject([{ id: 1, title: "Add magic link sign-in" }]);
  const task = await callForJson("getTask", { actorId: "agent-00000002", taskId: 1 });
  expect(task).toMatchObject({
    status: "IN_PROGRESS",
    description: "Sign in from a link sent by email.",
    subtasks: [{ title: "Expire the tokens after 15 minutes", checked: false }],
  });
});

test("a session that reads a task joins its actors, which the read leaves out, and a read without an actor is refused", async () => {
  await call("createTask", { actorId: "agent-11111111", title: "Add magic link sign-in" });

  const task = await callForJson("getTask", { actorId: "agent-00000002", taskId: 1 });

  expect(task).not.toHaveProperty("actors");
  expect(getTask(database, { taskId: 1 }).actors).toMatchObject([
    { id: "agent-00000002", hasChangedTask: false },
    { id: "agent-11111111", hasChangedTask: true },
  ]);
  expect((await call("getTask", { taskId: 1 })).isError).toBe(true);
  expect((await call("getTask", { actorId: "my-actor", taskId: 1 })).text).toContain(
    "createActorId",
  );
});

test("the reads of a task leave out the color of its project, its creation date and its subtask counts", async () => {
  await call("createProject", { actorId: "agent-11111111", name: "Storefront", color: "sky" });
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    projectId: 1,
  });
  const taskSummary = {
    id: 1,
    title: "Add magic link sign-in",
    status: "TODO",
    updatedAt: expect.any(String),
    links: [],
    project: { id: 1, name: "Storefront" },
    tags: [],
  };

  expect(await callForJson("listTasks", {})).toEqual([taskSummary]);
  expect(await callForJson("findTasks", { query: "magic link" })).toEqual([taskSummary]);
  expect(await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 })).toEqual({
    ...taskSummary,
    description: null,
    subtasks: [],
  });
});

test("the reads of a task count its subtasks that remain to check until none does, and getTask gives its subtasks without their position", async () => {
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    subtasks: ["Send the link", "Verify the token"],
  });
  await call("checkSubtask", { actorId: "agent-11111111", subtaskId: 2 });
  const taskSummary = {
    id: 1,
    title: "Add magic link sign-in",
    status: "TODO",
    updatedAt: expect.any(String),
    remainingSubtaskCount: 1,
    links: [],
    project: null,
    tags: [],
  };

  expect(await callForJson("listTasks", {})).toEqual([taskSummary]);
  expect(await callForJson("findTasks", { query: "magic link" })).toEqual([taskSummary]);
  expect(await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 })).toEqual({
    ...taskSummary,
    description: null,
    subtasks: [
      { id: 1, title: "Send the link", checked: false },
      { id: 2, title: "Verify the token", checked: true },
    ],
  });

  await call("checkSubtask", { actorId: "agent-11111111", subtaskId: 1 });

  const [taskWithoutRemainingSubtask] = z
    .array(z.record(z.string(), z.unknown()))
    .parse(await callForJson("listTasks", {}));
  expect(taskWithoutRemainingSubtask).not.toHaveProperty("remainingSubtaskCount");
});

test("the reads of a task give its archiving date once it is archived", async () => {
  await call("createTask", { actorId: "agent-11111111", title: "Add magic link sign-in" });
  await call("updateTask", { actorId: "agent-11111111", taskId: 1, status: "DONE" });

  const archivedTask = { id: 1, status: "DONE", archivedAt: expect.any(String) };
  expect(await callForJson("listTasks", {})).toMatchObject([archivedTask]);
  expect(await callForJson("findTasks", { query: "magic link" })).toMatchObject([archivedTask]);
  expect(await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 })).toMatchObject(
    archivedTask,
  );
});

test("listTasks returns 50 tasks at most unless a limit is given, where its action returns them all", async () => {
  for (let taskNumber = 1; taskNumber <= 51; taskNumber += 1) {
    createTask(database, { actorId: "agent-11111111", title: `Task ${taskNumber}` });
  }

  expect(await callForJson("listTasks", {})).toHaveLength(50);
  expect(await callForJson("listTasks", { limit: 51 })).toHaveLength(51);
  expect(listTasks(database, {})).toHaveLength(51);
  const { tools } = await client.listTools();
  const listTasksTool = tools.find((tool) => tool.name === "listTasks");
  expect(listTasksTool?.description).toContain("50 at most unless a limit is given");
  expect(listTasksTool?.inputSchema.properties?.limit).toMatchObject({
    default: 50,
    description: "Maximum number of tasks returned, keeping the first ones of the sorting",
  });
  expect(await call("listTasks", { unknownFilter: true })).toMatchObject({ isError: true });
});

test("creating a task returns the ids of its subtasks, ready to be checked", async () => {
  const created = await callForJson("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    subtasks: ["Send the link", "Verify the token"],
  });

  expect(created).toEqual({
    taskId: 1,
    subtasks: [
      { id: 1, title: "Send the link" },
      { id: 2, title: "Verify the token" },
    ],
  });
  await call("checkSubtask", { actorId: "agent-11111111", subtaskId: 2 });
  expect(await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 })).toMatchObject({
    subtasks: [
      { title: "Send the link", checked: false },
      { title: "Verify the token", checked: true },
    ],
  });
});

test("a session creates a tag, puts it on a task and finds the task from it", async () => {
  const created = await callForJson("createTag", { actorId: "agent-11111111", name: "bug" });
  expect(created).toEqual({ tagId: 1 });
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    tagIds: [1],
  });
  await call("createTask", { actorId: "agent-11111111", title: "Fix the invoice export" });
  await call("assignTag", { actorId: "agent-11111111", taskId: 2, tagId: 1 });
  await call("unassignTag", { actorId: "agent-11111111", taskId: 1, tagId: 1 });
  await call("renameTag", { actorId: "agent-11111111", tagId: 1, name: "defect" });

  expect(await callForJson("listTags", {})).toEqual([{ id: 1, name: "defect" }]);
  expect(await callForJson("listTasks", { tagId: 1 })).toMatchObject([
    { id: 2, tags: [{ id: 1, name: "defect" }] },
  ]);
  const duplicate = await call("createTag", { actorId: "agent-11111111", name: "defect" });
  expect(duplicate).toEqual({ isError: true, text: 'Tag 1 is already named "defect"' });
});

test("adding subtasks returns their ids, ready to be checked", async () => {
  await call("createTask", { actorId: "agent-11111111", title: "Add magic link sign-in" });

  const added = await callForJson("addSubtasks", {
    actorId: "agent-11111111",
    taskId: 1,
    titles: ["Send the link", "Verify the token"],
  });

  expect(added).toEqual({
    subtasks: [
      { id: 1, title: "Send the link" },
      { id: 2, title: "Verify the token" },
    ],
  });
});

test("a write without a result answers Done", async () => {
  await call("createTask", { actorId: "agent-11111111", title: "Add magic link sign-in" });

  expect(
    await call("updateTask", { actorId: "agent-11111111", taskId: 1, status: "IN_PROGRESS" }),
  ).toEqual({ text: "Done", isError: false });
});

test("a broken rule comes back as a tool error with its message", async () => {
  await call("createTask", { actorId: "agent-11111111", title: "Add magic link sign-in" });

  expect(
    await call("assignProject", { actorId: "agent-11111111", taskId: 1, projectId: 42 }),
  ).toEqual({
    text: "Project 42 does not exist",
    isError: true,
  });
});

test("an invalid input comes back as a tool error", async () => {
  const consoleError = vi.spyOn(console, "error");

  const result = await call("createTask", { actorId: "agent-11111111", title: "" });

  expect(result.isError).toBe(true);
  expect(consoleError).not.toHaveBeenCalled();
});

test("createActorId gives the same identifier to the same tool and session", async () => {
  const session = { tool: "claude-code", sessionId: "060e33c3-bb78-44b0-8adb-45f7aaaa7cca" };

  const first = await callForJson("createActorId", session);

  expect(await callForJson("createActorId", session)).toEqual(first);
  expect(await callForJson("createActorId", { tool: "claude-code" })).not.toEqual(first);
});

test("a write accepts the identifier from createActorId and refuses a made-up one", async () => {
  const { text: generated } = await call("createActorId", { tool: "claude-code" });
  const { actorId } = z.object({ actorId: z.string() }).parse(JSON.parse(generated));

  expect(await callForJson("createTask", { actorId, title: "Add magic link sign-in" })).toEqual({
    taskId: 1,
    subtasks: [],
  });
  const refused = await call("createTask", { actorId: "my-actor", title: "Another task" });
  expect(refused.isError).toBe(true);
  expect(refused.text).toContain("createActorId");
});
