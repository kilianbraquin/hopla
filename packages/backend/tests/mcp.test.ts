import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { listFollowedLinks } from "../src/actions/followed-links.ts";
import { recordLinkEvents } from "../src/actions/link-events.ts";
import { updateSettings } from "../src/actions/settings.ts";
import { getTask, listTasks } from "../src/actions/task-queries.ts";
import { createTask } from "../src/actions/tasks.ts";
import { createApp } from "../src/app.ts";
import type { Database } from "../src/database/client.ts";
import { SETUP_WORKFLOW_TEXT } from "../src/mcp/setup-workflow-text.ts";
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
    "addWorkingDirectories",
    "assignParentTask",
    "assignProject",
    "assignTag",
    "createActorId",
    "createProject",
    "createTag",
    "createTask",
    "findTasks",
    "getTask",
    "listProjects",
    "listTags",
    "listTasks",
    "removeLink",
    "removeWorkingDirectory",
    "renameTag",
    "setupWorkflow",
    "unassignParentTask",
    "unassignProject",
    "unassignTag",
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
    "setupWorkflow",
  ]);
  expect(namesOfToolsWith("idempotentHint")).toEqual([
    "addLink",
    "addWorkingDirectories",
    "assignParentTask",
    "assignProject",
    "assignTag",
    "renameTag",
    "unassignParentTask",
    "unassignProject",
    "unassignTag",
    "updateProject",
    "updateTask",
  ]);
  expect(namesOfToolsWith("destructiveHint")).toEqual([
    "assignParentTask",
    "assignProject",
    "removeLink",
    "removeWorkingDirectory",
    "renameTag",
    "unassignParentTask",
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
    expect(fieldSchema(toolName, "status")).toContain("BACKLOG: not to be started yet");
    expect(fieldSchema(toolName, "status")).toContain("NEXT: chosen to be started next");
  }
  const linkPurpose = "one of its web pages";
  expect(fieldSchema("createTask", "links")).toContain(linkPurpose);
  expect(fieldSchema("addLink", "url")).toContain(linkPurpose);
  for (const toolName of ["createTag", "renameTag"]) {
    expect(fieldSchema(toolName, "name")).toContain("which no other tag carries");
  }
  for (const toolName of ["createProject", "updateProject"]) {
    expect(fieldSchema(toolName, "description")).toContain("What the project covers");
  }
  const workingDirectoryPurpose = "Absolute path of a folder of the user's machine";
  expect(fieldSchema("addWorkingDirectories", "workingDirectories")).toContain(
    workingDirectoryPurpose,
  );
  expect(fieldSchema("removeWorkingDirectory", "workingDirectory")).toContain(
    workingDirectoryPurpose,
  );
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

test("setupWorkflow answers the text that sets up the workflow with its line breaks, not as JSON", async () => {
  const { text } = await call("setupWorkflow", {});

  expect(text).toBe(SETUP_WORKFLOW_TEXT);
});

test("a session creates and updates a task, and a later session resumes it from its description", async () => {
  const created = await callForJson("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    links: ["https://acme.atlassian.net/browse/PROJ-42"],
    status: "IN_PROGRESS",
  });
  expect(created).toEqual({ taskId: 1 });
  await call("updateTask", {
    actorId: "agent-11111111",
    taskId: 1,
    description: "Sign in from a link sent by email.",
  });

  const found = await callForJson("findTasks", { query: "proj-42" });
  expect(found).toMatchObject([{ id: 1, title: "Add magic link sign-in" }]);
  const task = await callForJson("getTask", { actorId: "agent-00000002", taskId: 1 });
  expect(task).toMatchObject({
    status: "IN_PROGRESS",
    description: "Sign in from a link sent by email.",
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

test("the reads of a task leave out the color of its project and its creation date", async () => {
  await call("createProject", { actorId: "agent-11111111", name: "Storefront", color: "sky" });
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    status: "NEXT",
    projectId: 1,
  });
  const taskSummary = {
    id: 1,
    title: "Add magic link sign-in",
    status: "NEXT",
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
  });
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

test("the reads of a task give what it waits for once it is known", async () => {
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Draw the Halloween logo",
    status: "WAITING",
    waitingFor: { kind: "date", date: "2020-10-01" },
  });

  const waitingTask = {
    id: 1,
    waitingFor: { kind: "date", date: "2020-10-01", isFulfilled: true },
  };
  expect(await callForJson("listTasks", {})).toMatchObject([waitingTask]);
  expect(await callForJson("findTasks", { query: "logo" })).toMatchObject([waitingTask]);
  expect(await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 })).toMatchObject(
    waitingTask,
  );
});

test("getTask gives the tasks that a task waits for by their id, title and status alone", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release" });
  await call("createTask", {
    actorId,
    title: "Announce the release",
    status: "WAITING",
    waitingFor: { kind: "tasks", taskIds: [1] },
  });

  const task = await callForJson("getTask", { actorId, taskId: 2 });

  expect(task).toHaveProperty("waitingFor", {
    kind: "tasks",
    tasks: [{ id: 1, title: "Publish the release", status: "BACKLOG" }],
    isFulfilled: false,
  });
  expect(task).not.toHaveProperty("awaitedTaskSummaries");
});

test("a session reads what others did on the pull requests that a task waits for, without the ids of the events", async () => {
  updateSettings(database, { enabledIntegrations: ["github"] });
  const pullRequestUrl = "https://github.com/acme/app/pull/12";
  await call("createTask", {
    actorId: "agent-11111111",
    title: "Add magic link sign-in",
    status: "WAITING",
    waitingFor: { kind: "linkActivity" },
    links: [pullRequestUrl],
  });
  for (const followedLink of listFollowedLinks(database, { integrationId: "github" })) {
    recordLinkEvents(database, {
      linkId: followedLink.linkId,
      followedSince: followedLink.followedSince,
      lastReadPosition: null,
      events: [
        {
          externalId: "review-1",
          event: { kind: "review", decision: "approved" },
          author: { name: "ada", isBot: false },
          occurredAt: new Date("2027-01-04T10:00:00Z"),
        },
      ],
    });
  }

  const waitingFor = {
    kind: "linkActivity",
    links: [
      {
        url: pullRequestUrl,
        events: [
          {
            kind: "review",
            decision: "approved",
            author: { name: "ada", isBot: false },
            occurredAt: "2027-01-04T10:00:00.000Z",
          },
        ],
      },
    ],
  };
  const task = await callForJson("getTask", { actorId: "agent-11111111", taskId: 1 });
  const listedTasks = await callForJson("listTasks", {});
  expect(task).toHaveProperty("waitingFor", waitingFor);
  expect(task).not.toHaveProperty("followableUrls");
  expect(listedTasks).toHaveProperty("0.waitingFor", waitingFor);
});

test("a session groups tasks under a parent task and reads the group from either side", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release", status: "IN_PROGRESS" });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });
  await call("createTask", { actorId, title: "Take the screenshots", status: "DONE" });

  expect((await call("assignParentTask", { actorId, taskId: 3, parentTaskId: 1 })).text).toBe(
    "Done",
  );

  const parentTask = await callForJson("getTask", { actorId, taskId: 1 });
  expect(parentTask).toMatchObject({
    subtaskProgress: { done: 1, total: 2 },
    subtasks: [
      { id: 2, title: "Write the changelog", status: "BACKLOG" },
      { id: 3, title: "Take the screenshots", status: "DONE" },
    ],
  });
  expect(parentTask).not.toHaveProperty("parentTask");
  const subtask = await callForJson("getTask", { actorId, taskId: 2 });
  expect(subtask).toMatchObject({
    parentTask: { id: 1, title: "Publish the release", status: "IN_PROGRESS" },
  });
  expect(subtask).not.toHaveProperty("subtasks");
  expect(subtask).not.toHaveProperty("subtaskProgress");

  expect((await call("unassignParentTask", { actorId, taskId: 3 })).text).toBe("Done");

  expect(await callForJson("getTask", { actorId, taskId: 3 })).not.toHaveProperty("parentTask");
});

test("getTask gives the subtasks of a parent task by their id, title and status alone", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release" });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });

  expect(await callForJson("getTask", { actorId, taskId: 1 })).toHaveProperty("subtasks", [
    { id: 2, title: "Write the changelog", status: "BACKLOG" },
  ]);
});

test("getTask gives a subtask with the description, the links and the subtasks of its parent task, whose actors the session does not join", async () => {
  const actorId = "agent-11111111";
  await call("createTask", {
    actorId,
    title: "Publish the release",
    description: "Release the magic link sign-in.",
    links: ["https://example.com/release"],
  });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });
  await call("createTask", {
    actorId,
    title: "Take the screenshots",
    status: "DONE",
    parentTaskId: 1,
  });

  const subtask = await callForJson("getTask", { actorId: "agent-00000002", taskId: 2 });

  expect(subtask).toHaveProperty("parentTask", {
    id: 1,
    title: "Publish the release",
    status: "BACKLOG",
    description: "Release the magic link sign-in.",
    links: ["https://example.com/release"],
    subtasks: [
      { id: 2, title: "Write the changelog", status: "BACKLOG" },
      { id: 3, title: "Take the screenshots", status: "DONE" },
    ],
  });
  expect(getTask(database, { taskId: 1 }).actors.map((actor) => actor.id)).toEqual([actorId]);
});

test("listTasks and findTasks give the parent task of a subtask by its id, title and status alone", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release", description: "In March." });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });
  const parentTask = { id: 1, title: "Publish the release", status: "BACKLOG" };

  expect(await callForJson("listTasks", { hasSubtasks: false })).toHaveProperty(
    [0, "parentTask"],
    parentTask,
  );
  expect(await callForJson("findTasks", { query: "changelog" })).toHaveProperty(
    [0, "parentTask"],
    parentTask,
  );
});

test("listTasks lists the parent tasks, and does not take the grouping of the rows of the client", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release" });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });

  expect(await callForJson("listTasks", { hasSubtasks: true })).toMatchObject([
    { id: 1, subtaskProgress: { done: 0, total: 1 } },
  ]);
  expect(await callForJson("listTasks", { hasSubtasks: false })).toMatchObject([
    { id: 2, parentTask: { id: 1 } },
  ]);
  expect((await call("listTasks", { groupedByParentTask: true })).isError).toBe(true);
});

test("listProjects gives the active parent tasks of each project, and nothing for a project without one", async () => {
  const actorId = "agent-11111111";
  await call("createProject", { actorId, name: "Storefront" });
  await call("createProject", { actorId, name: "Back office" });
  await call("createTask", { actorId, title: "Publish the release", projectId: 1 });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });
  await call("createTask", { actorId, title: "Rework the menu", projectId: 1, status: "DONE" });
  await call("createTask", { actorId, title: "Draw the icons", parentTaskId: 3 });
  await call("createTask", { actorId, title: "Export the refunds", projectId: 2 });

  const projects = await callForJson("listProjects", {});

  expect(projects).toEqual([
    {
      id: 1,
      name: "Storefront",
      description: null,
      color: expect.any(String),
      parentTasks: [{ id: 1, title: "Publish the release", status: "BACKLOG" }],
    },
    { id: 2, name: "Back office", description: null, color: expect.any(String) },
  ]);
});

test("a session adds working directories to a project, reads them in listProjects and removes them", async () => {
  const actorId = "agent-11111111";
  await call("createProject", { actorId, name: "Storefront" });
  await call("createProject", { actorId, name: "Back office" });
  const listWorkingDirectories = async () =>
    z
      .array(z.object({ name: z.string(), workingDirectories: z.array(z.string()).optional() }))
      .parse(await callForJson("listProjects", {}));

  const added = await call("addWorkingDirectories", {
    actorId,
    projectId: 1,
    workingDirectories: ["/repositories/storefront", "/repositories/design-system"],
  });
  expect(added).toEqual({ text: "Done", isError: false });
  expect(await listWorkingDirectories()).toEqual([
    {
      name: "Storefront",
      workingDirectories: ["/repositories/storefront", "/repositories/design-system"],
    },
    { name: "Back office" },
  ]);

  for (const workingDirectory of ["/repositories/storefront", "/repositories/design-system"]) {
    await call("removeWorkingDirectory", { actorId, projectId: 1, workingDirectory });
  }
  expect(await listWorkingDirectories()).toEqual([{ name: "Storefront" }, { name: "Back office" }]);
});

test("a second level of subtasks comes back as a tool error that tells what to do", async () => {
  const actorId = "agent-11111111";
  await call("createTask", { actorId, title: "Publish the release" });
  await call("createTask", { actorId, title: "Write the changelog", parentTaskId: 1 });

  const secondLevel = await call("createTask", {
    actorId,
    title: "List the fixes",
    parentTaskId: 2,
  });

  expect(secondLevel.isError).toBe(true);
  expect(secondLevel.text).toContain("choose task 1 as the parent task");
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

test("listTasks gives the whole description of the tasks it lists once asked for", async () => {
  const actorId = "agent-11111111";
  const longDescription = "Sign in from a link sent by email. ".repeat(200).trim();
  const pullRequestUrl = "https://github.com/acme/app/pull/12";
  await call("createProject", { actorId, name: "Storefront" });
  await call("createTask", {
    actorId,
    title: "Add magic link sign-in",
    description: longDescription,
    links: [pullRequestUrl],
    projectId: 1,
  });
  await call("createTask", { actorId, title: "Rework the menu", projectId: 1 });
  await call("createTask", { actorId, title: "Export the refunds", description: "As a CSV file." });

  expect(
    await callForJson("listTasks", { projectId: 1, sorting: "title", withDescription: true }),
  ).toMatchObject([
    { id: 1, description: longDescription },
    { id: 2, description: null },
  ]);
  expect(
    await callForJson("listTasks", {
      anyOfTaskIds: [1, 3],
      sorting: "title",
      withDescription: true,
    }),
  ).toMatchObject([
    { id: 1, description: longDescription, links: [pullRequestUrl] },
    { id: 3, description: "As a CSV file.", links: [] },
  ]);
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
  expect(await callForJson("createActorId", { tool: "other" })).not.toEqual(first);
});

test("createActorId tells a Claude Code session without its id how to read it", async () => {
  const refused = await call("createActorId", { tool: "claude-code" });

  expect(refused.isError).toBe(true);
  expect(refused.text).toContain("echo $CLAUDE_CODE_SESSION_ID");
});

test("a write accepts the identifier from createActorId and refuses a made-up one", async () => {
  const { text: generated } = await call("createActorId", { tool: "other" });
  const { actorId } = z.object({ actorId: z.string() }).parse(JSON.parse(generated));

  expect(await callForJson("createTask", { actorId, title: "Add magic link sign-in" })).toEqual({
    taskId: 1,
  });
  const refused = await call("createTask", { actorId: "my-actor", title: "Another task" });
  expect(refused.isError).toBe(true);
  expect(refused.text).toContain("createActorId");
});
