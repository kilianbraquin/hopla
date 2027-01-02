import type { ApiRoutes } from "@hopla/backend/api";
import { hc, type InferRequestType, type InferResponseType } from "hono/client";
import type { Locale } from "@/paraglide/runtime.js";

const client = hc<ApiRoutes>("/api");

export type TaskSummary = InferResponseType<typeof client.tasks.$get, 200>[number];
export type TaskDetails = InferResponseType<(typeof client.tasks)[":id"]["$get"], 200>;
export type TaskStatus = TaskSummary["status"];
export type WaitingFor = NonNullable<TaskSummary["waitingFor"]>;
export type FollowedLink = Extract<WaitingFor, { kind: "linkActivity" }>["links"][number];
export type LinkEvent = FollowedLink["events"][number];
export type AwaitedTask = Extract<WaitingFor, { kind: "tasks" }>["tasks"][number];
export type TaskActor = TaskDetails["actors"][number];
export type Project = InferResponseType<typeof client.projects.$get, 200>[number];
export type ProjectColor = Project["color"];
export type Tag = InferResponseType<typeof client.tags.$get, 200>[number];
export type Settings = InferResponseType<typeof client.settings.$get, 200>;
export type IntegrationId = Settings["enabledIntegrations"][number];
type ClaudeCodeSessionInfo = InferResponseType<
  (typeof client.integrations)["claude-code"]["sessions"][":sessionId"]["$get"],
  200
>;
type MachineRepositories = InferResponseType<typeof client.repositories.$get, 200>;
type Version = InferResponseType<typeof client.version.$get, 200>;
type LatestVersion = InferResponseType<typeof client.version.latest.$get, 200>;
type Releases = InferResponseType<typeof client.releases.$get, 200>;

export type JiraConnection = NonNullable<
  InferResponseType<typeof client.integrations.jira.connection.$get, 200>
>;
export type JiraConnectionStatus = JiraConnection["status"];
export type JiraConnectionSaveFailure = InferResponseType<
  typeof client.integrations.jira.connection.$put,
  422
>["status"];
type JiraConnectionInput = InferRequestType<
  typeof client.integrations.jira.connection.$put
>["json"];
export type JiraIssue = InferResponseType<
  (typeof client.integrations.jira.issues)[":key"]["$get"],
  200
>;
export type GithubConnection = InferResponseType<
  typeof client.integrations.github.connection.$get,
  200
>;
export type GithubPullRequest = InferResponseType<
  (typeof client.integrations.github)["pull-requests"][":owner"][":repository"][":number"]["$get"],
  200
>;
type LinkPage = InferResponseType<(typeof client)["link-pages"]["$get"], 200>;
export type Inbox = InferResponseType<typeof client.inbox.$get, 200>;
export type TaskSuggestion = Inbox["taskSuggestions"][number];
export type Synchronization = NonNullable<Inbox["synchronization"]>;

export type TaskFilters = {
  archived?: boolean;
  projectId?: number;
  tagId?: number;
};

// What a task list asks the backend for: the filters of its page, then what the backend narrows, sorts and limits its tasks by. A task matches a property once it has one of its values, null standing for the tasks without a project or without a tag.
export type TaskListQuery = TaskFilters & {
  anyOfStatuses?: TaskStatus[];
  anyOfProjectIds?: (number | null)[];
  anyOfTagIds?: (number | null)[];
  pullRequestNumber?: number;
  query?: string;
  groupedByParentTask?: boolean;
  sorting?: InferRequestType<typeof client.tasks.$get>["query"]["sorting"];
  limit?: number;
};

export class NotFoundError extends Error {}

// A failed read keeps what the cache holds, where a null would replace it: a third party out of
// reach says nothing of what was read from it before.
export class UnreachableError extends Error {}

export class DuplicateLinkError extends Error {}

export class DuplicateTagError extends Error {}

function assertStatus<Response extends { status: number }, Status extends number>(
  response: Response,
  expectedStatus: Status,
  action: string,
): asserts response is Response & { status: Status } {
  if (response.status !== expectedStatus) {
    throw new Error(`${action} failed with status ${response.status}`);
  }
}

function toBooleanQueryParam(value: boolean): "true" | "false" {
  return value ? "true" : "false";
}

const WITHOUT_PROJECT_QUERY_VALUE = "no-project";
const WITHOUT_TAG_QUERY_VALUE = "no-tag";

export async function fetchTasks({
  archived,
  projectId,
  tagId,
  anyOfStatuses,
  anyOfProjectIds,
  anyOfTagIds,
  pullRequestNumber,
  query,
  groupedByParentTask,
  sorting,
  limit,
}: TaskListQuery): Promise<TaskSummary[]> {
  const response = await client.tasks.$get({
    query: {
      archived: archived === undefined ? undefined : toBooleanQueryParam(archived),
      projectId: projectId === undefined ? undefined : String(projectId),
      tagId: tagId === undefined ? undefined : String(tagId),
      anyOfStatuses,
      anyOfProjectIds: anyOfProjectIds?.map((anyOfProjectId) =>
        anyOfProjectId === null ? WITHOUT_PROJECT_QUERY_VALUE : String(anyOfProjectId),
      ),
      anyOfTagIds: anyOfTagIds?.map((anyOfTagId) =>
        anyOfTagId === null ? WITHOUT_TAG_QUERY_VALUE : String(anyOfTagId),
      ),
      pullRequestNumber: pullRequestNumber === undefined ? undefined : String(pullRequestNumber),
      query,
      groupedByParentTask:
        groupedByParentTask === undefined ? undefined : toBooleanQueryParam(groupedByParentTask),
      sorting,
      limit: limit === undefined ? undefined : String(limit),
    },
  });
  if (response.status === 404) {
    throw new NotFoundError((await response.json()).error);
  }
  assertStatus(response, 200, "Listing the tasks");
  return response.json();
}

export async function fetchTask(taskId: string): Promise<TaskDetails> {
  const response = await client.tasks[":id"].$get({ param: { id: taskId } });
  if (response.status === 404) {
    throw new NotFoundError((await response.json()).error);
  }
  assertStatus(response, 200, `Reading task ${taskId}`);
  return response.json();
}

type NewTask = {
  title: string;
  status: TaskStatus;
  projectId?: number;
  parentTaskId?: number;
  links?: string[];
};

export async function createTask(newTask: NewTask): Promise<number> {
  const response = await client.tasks.$post({ json: newTask });
  assertStatus(response, 201, "Creating a task");
  return (await response.json()).id;
}

export async function createGettingStartedTasks(locale: Locale): Promise<void> {
  const response = await client["getting-started-tasks"].$post({ json: { locale } });
  assertStatus(response, 204, "Creating the getting started tasks");
}

export async function deleteTask(taskId: number): Promise<void> {
  const response = await client.tasks[":id"].$delete({ param: { id: String(taskId) } });
  assertStatus(response, 204, `Deleting task ${taskId}`);
}

export async function createProject(name: string): Promise<number> {
  const response = await client.projects.$post({ json: { name } });
  assertStatus(response, 201, "Creating a project");
  return (await response.json()).id;
}

export async function updateProject(
  projectId: number,
  changes: Partial<Pick<Project, "name" | "description" | "color">>,
): Promise<void> {
  const response = await client.projects[":id"].$patch({
    param: { id: String(projectId) },
    json: changes,
  });
  assertStatus(response, 204, `Changing project ${projectId}`);
}

export async function moveProject(projectId: number, position: number): Promise<void> {
  const response = await client.projects[":id"].position.$put({
    param: { id: String(projectId) },
    json: { position },
  });
  assertStatus(response, 204, `Moving project ${projectId}`);
}

export async function deleteProject(projectId: number): Promise<void> {
  const response = await client.projects[":id"].$delete({ param: { id: String(projectId) } });
  assertStatus(response, 204, `Deleting project ${projectId}`);
}

export async function createTag(name: string): Promise<number> {
  const response = await client.tags.$post({ json: { name } });
  if (response.status === 409) {
    throw new DuplicateTagError((await response.json()).error);
  }
  assertStatus(response, 201, "Creating a tag");
  return (await response.json()).id;
}

export async function renameTag(tagId: number, name: string): Promise<void> {
  const response = await client.tags[":id"].$patch({
    param: { id: String(tagId) },
    json: { name },
  });
  if (response.status === 409) {
    throw new DuplicateTagError((await response.json()).error);
  }
  assertStatus(response, 204, `Renaming tag ${tagId}`);
}

export async function moveTag(tagId: number, position: number): Promise<void> {
  const response = await client.tags[":id"].position.$put({
    param: { id: String(tagId) },
    json: { position },
  });
  assertStatus(response, 204, `Moving tag ${tagId}`);
}

export async function deleteTag(tagId: number): Promise<void> {
  const response = await client.tags[":id"].$delete({ param: { id: String(tagId) } });
  assertStatus(response, 204, `Deleting tag ${tagId}`);
}

type TaskChanges = InferRequestType<(typeof client.tasks)[":id"]["$patch"]>["json"];

export async function updateTask(taskId: number, changes: TaskChanges): Promise<void> {
  const response = await client.tasks[":id"].$patch({
    param: { id: String(taskId) },
    json: changes,
  });
  assertStatus(response, 204, `Changing task ${taskId}`);
}

function toWaitingForInput(waitingFor: WaitingFor): NonNullable<TaskChanges["waitingFor"]> {
  switch (waitingFor.kind) {
    case "date":
      return { kind: "date", date: waitingFor.date };
    case "tasks":
      return { kind: "tasks", taskIds: waitingFor.tasks.map(({ id }) => id) };
    case "linkActivity":
      return { kind: "linkActivity" };
  }
}

export async function setWaitingFor(taskId: number, waitingFor: WaitingFor | null): Promise<void> {
  return updateTask(taskId, {
    waitingFor: waitingFor === null ? null : toWaitingForInput(waitingFor),
  });
}

export async function setTaskProject(taskId: number, projectId: number | null): Promise<void> {
  const param = { id: String(taskId) };
  const response =
    projectId === null
      ? await client.tasks[":id"].project.$delete({ param })
      : await client.tasks[":id"].project.$put({ param, json: { projectId } });
  assertStatus(response, 204, `Changing the project of task ${taskId}`);
}

export async function setParentTask(taskId: number, parentTaskId: number | null): Promise<void> {
  const param = { id: String(taskId) };
  const parentTask = client.tasks[":id"]["parent-task"];
  const response =
    parentTaskId === null
      ? await parentTask.$delete({ param })
      : await parentTask.$put({ param, json: { parentTaskId } });
  assertStatus(response, 204, `Changing the parent task of task ${taskId}`);
}

export async function setTaskTagAssigned(
  taskId: number,
  tagId: number,
  assigned: boolean,
): Promise<void> {
  const param = { id: String(taskId), tagId: String(tagId) };
  const taskTag = client.tasks[":id"].tags[":tagId"];
  const response = assigned ? await taskTag.$put({ param }) : await taskTag.$delete({ param });
  assertStatus(response, 204, `Changing the tags of task ${taskId}`);
}

export async function addLink(taskId: number, url: string): Promise<void> {
  const response = await client.tasks[":id"].links.$post({
    param: { id: String(taskId) },
    json: { url },
  });
  assertStatus(response, 204, `Adding a link to task ${taskId}`);
}

export async function updateLink(taskId: number, url: string, newUrl: string): Promise<void> {
  const response = await client.tasks[":id"].links.$patch({
    param: { id: String(taskId) },
    json: { url, newUrl },
  });
  if (response.status === 409) {
    throw new DuplicateLinkError((await response.json()).error);
  }
  if (response.status === NOT_FOUND) {
    throw new NotFoundError((await response.json()).error);
  }
  assertStatus(response, 204, `Changing a link of task ${taskId}`);
}

export async function removeLink(taskId: number, url: string): Promise<void> {
  const response = await client.tasks[":id"].links.$delete({
    param: { id: String(taskId) },
    json: { url },
  });
  assertStatus(response, 204, `Removing a link of task ${taskId}`);
}

export async function setLinkEventsSeen(events: LinkEvent[], seen: boolean): Promise<void> {
  const response = await client["link-events"].$patch({
    json: { ids: events.map(({ id }) => id), seen },
  });
  assertStatus(response, 204, "Changing seen link events");
}

export async function fetchProjects(): Promise<Project[]> {
  const response = await client.projects.$get();
  assertStatus(response, 200, "Listing the projects");
  return response.json();
}

export async function fetchTags(): Promise<Tag[]> {
  const response = await client.tags.$get();
  assertStatus(response, 200, "Listing the tags");
  return response.json();
}

export async function fetchSettings(): Promise<Settings> {
  const response = await client.settings.$get();
  assertStatus(response, 200, "Reading the settings");
  return response.json();
}

export async function fetchVersion(): Promise<Version> {
  const response = await client.version.$get();
  assertStatus(response, 200, "Reading the version");
  return response.json();
}

export async function fetchLatestVersion(): Promise<LatestVersion> {
  const response = await client.version.latest.$get();
  if (response.status === BAD_GATEWAY) {
    throw new UnreachableError("The latest version is out of reach");
  }
  assertStatus(response, 200, "Reading the latest version");
  return response.json();
}

export async function fetchReleases(): Promise<Releases> {
  const response = await client.releases.$get();
  if (response.status === BAD_GATEWAY) {
    throw new UnreachableError("The releases are out of reach");
  }
  assertStatus(response, 200, "Reading the releases");
  return response.json();
}

export async function updateSettings(changedSettings: Partial<Settings>): Promise<void> {
  const response = await client.settings.$patch({ json: changedSettings });
  assertStatus(response, 204, "Changing the settings");
}

export async function fetchJiraConnection(): Promise<JiraConnection | null> {
  const response = await client.integrations.jira.connection.$get();
  assertStatus(response, 200, "Reading the Jira connection");
  return response.json();
}

export async function fetchMachineRepositories(): Promise<MachineRepositories> {
  const response = await client.repositories.$get();
  assertStatus(response, 200, "Reading the repositories");
  return response.json();
}

const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

// The browser opens a few connections at a time: the suggestions, which read a page each, would keep
// the change the user makes waiting until they are all read.
const LOW_PRIORITY_OPTIONS = { init: { priority: "low" } } as const;

// Claude Code only knows the sessions that ran on the machine of the backend: any other one is
// shown without its info.
export async function fetchClaudeCodeSessionInfo(
  sessionId: string,
): Promise<ClaudeCodeSessionInfo | null> {
  const response = await client.integrations["claude-code"].sessions[":sessionId"].$get({
    param: { sessionId },
  });
  if (response.status === NOT_FOUND) {
    return null;
  }
  assertStatus(response, 200, `Reading the Claude Code session ${sessionId}`);
  return response.json();
}

// Jira may not hold the issue or refuse the connection: the link is shown without it.
export async function fetchJiraIssue(site: string, key: string): Promise<JiraIssue | null> {
  const response = await client.integrations.jira.issues[":key"].$get(
    { param: { key }, query: { site } },
    LOW_PRIORITY_OPTIONS,
  );
  if (response.status === BAD_GATEWAY && (await response.json()).status === "unreachable") {
    throw new UnreachableError(`${site} is out of reach`);
  }
  if (response.status === NOT_FOUND || response.status === BAD_GATEWAY) {
    return null;
  }
  assertStatus(response, 200, `Reading the Jira issue ${key}`);
  return response.json();
}

export async function updateJiraConnection(
  connection: JiraConnectionInput,
): Promise<"connected" | JiraConnectionSaveFailure> {
  const response = await client.integrations.jira.connection.$put({ json: connection });
  if (response.status === 422) {
    return (await response.json()).status;
  }
  assertStatus(response, 204, "Changing the Jira connection");
  return "connected";
}

export async function fetchLinkPage(url: string): Promise<LinkPage> {
  const response = await client["link-pages"].$get({ query: { url } });
  if (response.status === BAD_GATEWAY) {
    throw new UnreachableError(`${url} is out of reach`);
  }
  assertStatus(response, 200, `Reading the page of the link ${url}`);
  return response.json();
}

export async function fetchGithubConnection(): Promise<GithubConnection> {
  const response = await client.integrations.github.connection.$get();
  assertStatus(response, 200, "Reading the GitHub connection");
  return response.json();
}

// GitHub may not hold the pull request or refuse the token of gh: the link is shown without it.
export async function fetchGithubPullRequest(
  owner: string,
  repository: string,
  number: number,
): Promise<GithubPullRequest | null> {
  const response = await client.integrations.github["pull-requests"][":owner"][":repository"][
    ":number"
  ].$get({ param: { owner, repository, number: String(number) } }, LOW_PRIORITY_OPTIONS);
  if (response.status === BAD_GATEWAY && (await response.json()).status === "unreachable") {
    throw new UnreachableError("GitHub is out of reach");
  }
  if (response.status === NOT_FOUND || response.status === BAD_GATEWAY) {
    return null;
  }
  assertStatus(response, 200, `Reading the pull request ${owner}/${repository}#${number}`);
  return response.json();
}

export async function fetchInbox(): Promise<Inbox> {
  const response = await client.inbox.$get();
  assertStatus(response, 200, "Fetching the inbox");
  return response.json();
}

export async function synchronizeInbox(): Promise<void> {
  const response = await client.inbox.synchronization.$post();
  assertStatus(response, 204, "Synchronizing the inbox");
}

export async function setTaskSuggestionsIgnored(urls: string[], ignored: boolean): Promise<void> {
  const response = await client.inbox["task-suggestions"].$patch({ json: { urls, ignored } });
  assertStatus(response, 204, "Changing ignored task suggestions");
}

export async function markTaskSuggestionsSeen(urls: string[]): Promise<void> {
  const response = await client.inbox["task-suggestions"].$patch({ json: { urls, seen: true } });
  assertStatus(response, 204, "Marking task suggestions as seen");
}
