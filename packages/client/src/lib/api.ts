import type { ApiRoutes } from "@hopla/backend/api";
import { hc, type InferRequestType, type InferResponseType } from "hono/client";

const client = hc<ApiRoutes>("/api");

export type TaskSummary = InferResponseType<typeof client.tasks.$get, 200>[number];
export type TaskDetails = InferResponseType<(typeof client.tasks)[":id"]["$get"], 200>;
export type TaskStatus = TaskSummary["status"];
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
export type SignaledTask = Inbox["signaledTasks"][number];
export type Signal = SignaledTask["signals"][number];
export type TaskSuggestion = Inbox["taskSuggestions"][number];
export type Synchronization = NonNullable<Inbox["synchronization"]>;
type SeenLinkObservation = InferRequestType<
  (typeof client.inbox)["link-observations"]["$patch"]
>["json"]["observations"][number];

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
  sorting?: InferRequestType<typeof client.tasks.$get>["query"]["sorting"];
  limit?: number;
};

export class NotFoundError extends Error {}

export class DuplicateLinkError extends Error {}

export class DuplicateTagError extends Error {}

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
      sorting,
      limit: limit === undefined ? undefined : String(limit),
    },
  });
  if (response.status === 404) {
    throw new NotFoundError((await response.json()).error);
  }
  if (response.status !== 200) {
    throw new Error(`Listing the tasks failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchTask(taskId: string): Promise<TaskDetails> {
  const response = await client.tasks[":id"].$get({ param: { id: taskId } });
  if (response.status === 404) {
    throw new NotFoundError((await response.json()).error);
  }
  if (response.status !== 200) {
    throw new Error(`Reading task ${taskId} failed with status ${response.status}`);
  }
  return response.json();
}

type NewTask = { title: string; status: TaskStatus; projectId?: number; links?: string[] };

export async function createTask(newTask: NewTask): Promise<number> {
  const response = await client.tasks.$post({ json: newTask });
  if (response.status !== 201) {
    throw new Error(`Creating a task failed with status ${response.status}`);
  }
  return (await response.json()).id;
}

export async function deleteTask(taskId: number): Promise<void> {
  const response = await client.tasks[":id"].$delete({ param: { id: String(taskId) } });
  if (response.status !== 204) {
    throw new Error(`Deleting task ${taskId} failed with status ${response.status}`);
  }
}

export async function createProject(name: string): Promise<number> {
  const response = await client.projects.$post({ json: { name } });
  if (response.status !== 201) {
    throw new Error(`Creating a project failed with status ${response.status}`);
  }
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
  if (response.status !== 204) {
    throw new Error(`Changing project ${projectId} failed with status ${response.status}`);
  }
}

export async function moveProject(projectId: number, position: number): Promise<void> {
  const response = await client.projects[":id"].position.$put({
    param: { id: String(projectId) },
    json: { position },
  });
  if (response.status !== 204) {
    throw new Error(`Moving project ${projectId} failed with status ${response.status}`);
  }
}

export async function deleteProject(projectId: number): Promise<void> {
  const response = await client.projects[":id"].$delete({ param: { id: String(projectId) } });
  if (response.status !== 204) {
    throw new Error(`Deleting project ${projectId} failed with status ${response.status}`);
  }
}

export async function createTag(name: string): Promise<number> {
  const response = await client.tags.$post({ json: { name } });
  if (response.status === 409) {
    throw new DuplicateTagError((await response.json()).error);
  }
  if (response.status !== 201) {
    throw new Error(`Creating a tag failed with status ${response.status}`);
  }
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
  if (response.status !== 204) {
    throw new Error(`Renaming tag ${tagId} failed with status ${response.status}`);
  }
}

export async function moveTag(tagId: number, position: number): Promise<void> {
  const response = await client.tags[":id"].position.$put({
    param: { id: String(tagId) },
    json: { position },
  });
  if (response.status !== 204) {
    throw new Error(`Moving tag ${tagId} failed with status ${response.status}`);
  }
}

export async function deleteTag(tagId: number): Promise<void> {
  const response = await client.tags[":id"].$delete({ param: { id: String(tagId) } });
  if (response.status !== 204) {
    throw new Error(`Deleting tag ${tagId} failed with status ${response.status}`);
  }
}

export async function renameTask(taskId: number, title: string): Promise<void> {
  const response = await client.tasks[":id"].$patch({
    param: { id: String(taskId) },
    json: { title },
  });
  if (response.status !== 204) {
    throw new Error(`Renaming task ${taskId} failed with status ${response.status}`);
  }
}

export async function setTaskDescription(
  taskId: number,
  description: string | null,
): Promise<void> {
  const response = await client.tasks[":id"].$patch({
    param: { id: String(taskId) },
    json: { description },
  });
  if (response.status !== 204) {
    throw new Error(
      `Changing the description of task ${taskId} failed with status ${response.status}`,
    );
  }
}

export async function setTaskStatus(taskId: number, status: TaskStatus): Promise<void> {
  const response = await client.tasks[":id"].$patch({
    param: { id: String(taskId) },
    json: { status },
  });
  if (response.status !== 204) {
    throw new Error(`Changing the status of task ${taskId} failed with status ${response.status}`);
  }
}

export async function setTaskProject(taskId: number, projectId: number | null): Promise<void> {
  const param = { id: String(taskId) };
  const response =
    projectId === null
      ? await client.tasks[":id"].project.$delete({ param })
      : await client.tasks[":id"].project.$put({ param, json: { projectId } });
  if (response.status !== 204) {
    throw new Error(`Changing the project of task ${taskId} failed with status ${response.status}`);
  }
}

export async function setTaskTagAssigned(
  taskId: number,
  tagId: number,
  assigned: boolean,
): Promise<void> {
  const param = { id: String(taskId), tagId: String(tagId) };
  const taskTag = client.tasks[":id"].tags[":tagId"];
  const response = assigned ? await taskTag.$put({ param }) : await taskTag.$delete({ param });
  if (response.status !== 204) {
    throw new Error(`Changing the tags of task ${taskId} failed with status ${response.status}`);
  }
}

export async function setSubtaskChecked(subtaskId: number, checked: boolean): Promise<void> {
  const response = await client.subtasks[":id"].$patch({
    param: { id: String(subtaskId) },
    json: { checked },
  });
  if (response.status !== 204) {
    throw new Error(`Changing subtask ${subtaskId} failed with status ${response.status}`);
  }
}

export async function addSubtask(taskId: number, title: string): Promise<void> {
  const response = await client.tasks[":id"].subtasks.$post({
    param: { id: String(taskId) },
    json: { title },
  });
  if (response.status !== 201) {
    throw new Error(`Adding a subtask to task ${taskId} failed with status ${response.status}`);
  }
}

export async function renameSubtask(subtaskId: number, title: string): Promise<void> {
  const response = await client.subtasks[":id"].$patch({
    param: { id: String(subtaskId) },
    json: { title },
  });
  if (response.status !== 204) {
    throw new Error(`Renaming subtask ${subtaskId} failed with status ${response.status}`);
  }
}

export async function moveSubtask(subtaskId: number, position: number): Promise<void> {
  const response = await client.subtasks[":id"].position.$put({
    param: { id: String(subtaskId) },
    json: { position },
  });
  if (response.status !== 204) {
    throw new Error(`Moving subtask ${subtaskId} failed with status ${response.status}`);
  }
}

export async function removeSubtask(subtaskId: number): Promise<void> {
  const response = await client.subtasks[":id"].$delete({ param: { id: String(subtaskId) } });
  if (response.status !== 204) {
    throw new Error(`Removing subtask ${subtaskId} failed with status ${response.status}`);
  }
}

export async function addLink(taskId: number, url: string): Promise<void> {
  const response = await client.tasks[":id"].links.$post({
    param: { id: String(taskId) },
    json: { url },
  });
  if (response.status !== 204) {
    throw new Error(`Adding a link to task ${taskId} failed with status ${response.status}`);
  }
}

export async function updateLink(taskId: number, url: string, newUrl: string): Promise<void> {
  const response = await client.tasks[":id"].links.$patch({
    param: { id: String(taskId) },
    json: { url, newUrl },
  });
  if (response.status === 409) {
    throw new DuplicateLinkError((await response.json()).error);
  }
  if (response.status !== 204) {
    throw new Error(`Changing a link of task ${taskId} failed with status ${response.status}`);
  }
}

export async function removeLink(taskId: number, url: string): Promise<void> {
  const response = await client.tasks[":id"].links.$delete({
    param: { id: String(taskId) },
    json: { url },
  });
  if (response.status !== 204) {
    throw new Error(`Removing a link of task ${taskId} failed with status ${response.status}`);
  }
}

export async function fetchProjects(): Promise<Project[]> {
  const response = await client.projects.$get();
  if (!response.ok) {
    throw new Error(`Listing the projects failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchTags(): Promise<Tag[]> {
  const response = await client.tags.$get();
  if (!response.ok) {
    throw new Error(`Listing the tags failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchSettings(): Promise<Settings> {
  const response = await client.settings.$get();
  if (!response.ok) {
    throw new Error(`Reading the settings failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchVersion(): Promise<string> {
  const response = await client.version.$get();
  if (!response.ok) {
    throw new Error(`Reading the version failed with status ${response.status}`);
  }
  return (await response.json()).version;
}

export async function updateSettings(changedSettings: Partial<Settings>): Promise<void> {
  const response = await client.settings.$patch({ json: changedSettings });
  if (response.status !== 204) {
    throw new Error(`Changing the settings failed with status ${response.status}`);
  }
}

export async function fetchJiraConnection(): Promise<JiraConnection | null> {
  const response = await client.integrations.jira.connection.$get();
  if (response.status !== 200) {
    throw new Error(`Reading the Jira connection failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchMachineRepositories(): Promise<MachineRepositories> {
  const response = await client.repositories.$get();
  if (response.status !== 200) {
    throw new Error(`Reading the repositories failed with status ${response.status}`);
  }
  return response.json();
}

const NOT_FOUND = 404;
const BAD_GATEWAY = 502;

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
  if (response.status !== 200) {
    throw new Error(
      `Reading the Claude Code session ${sessionId} failed with status ${response.status}`,
    );
  }
  return response.json();
}

// Jira may not hold the issue, refuse the connection or be out of reach: the link is shown
// without it.
export async function fetchJiraIssue(site: string, key: string): Promise<JiraIssue | null> {
  const response = await client.integrations.jira.issues[":key"].$get({
    param: { key },
    query: { site },
  });
  if (response.status === NOT_FOUND || response.status === BAD_GATEWAY) {
    return null;
  }
  if (response.status !== 200) {
    throw new Error(`Reading the Jira issue ${key} failed with status ${response.status}`);
  }
  return response.json();
}

export async function updateJiraConnection(
  connection: JiraConnectionInput,
): Promise<"connected" | JiraConnectionSaveFailure> {
  const response = await client.integrations.jira.connection.$put({ json: connection });
  if (response.status === 204) {
    return "connected";
  }
  if (response.status === 422) {
    return (await response.json()).status;
  }
  throw new Error(`Changing the Jira connection failed with status ${response.status}`);
}

// The site of a link may be out of reach or on a private network, which the backend does not
// read: the link is shown without its page.
export async function fetchLinkPage(url: string): Promise<LinkPage | null> {
  const response = await client["link-pages"].$get({ query: { url } });
  if (response.status === NOT_FOUND || response.status === BAD_GATEWAY) {
    return null;
  }
  if (response.status !== 200) {
    throw new Error(`Reading the page of the link ${url} failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchGithubConnection(): Promise<GithubConnection> {
  const response = await client.integrations.github.connection.$get();
  if (response.status !== 200) {
    throw new Error(`Reading the GitHub connection failed with status ${response.status}`);
  }
  return response.json();
}

// GitHub may not hold the pull request, refuse the token of gh or be out of reach: the link
// is shown without it.
export async function fetchGithubPullRequest(
  owner: string,
  repository: string,
  number: number,
): Promise<GithubPullRequest | null> {
  const response = await client.integrations.github["pull-requests"][":owner"][":repository"][
    ":number"
  ].$get({ param: { owner, repository, number: String(number) } });
  if (response.status === NOT_FOUND || response.status === BAD_GATEWAY) {
    return null;
  }
  if (response.status !== 200) {
    throw new Error(
      `Reading the pull request ${owner}/${repository}#${number} failed with status ${response.status}`,
    );
  }
  return response.json();
}

export async function fetchInbox(): Promise<Inbox> {
  const response = await client.inbox.$get();
  if (response.status !== 200) {
    throw new Error(`Fetching the inbox failed with status ${response.status}`);
  }
  return response.json();
}

export async function synchronizeInbox(): Promise<void> {
  const response = await client.inbox.synchronization.$post();
  if (response.status !== 204) {
    throw new Error(`Synchronizing the inbox failed with status ${response.status}`);
  }
}

export async function updateSeenLinkObservations(
  observations: SeenLinkObservation[],
): Promise<void> {
  const response = await client.inbox["link-observations"].$patch({ json: { observations } });
  if (response.status !== 204) {
    throw new Error(`Changing what was seen of links failed with status ${response.status}`);
  }
}

export async function setTaskSuggestionsIgnored(urls: string[], ignored: boolean): Promise<void> {
  const response = await client.inbox["task-suggestions"].$patch({ json: { urls, ignored } });
  if (response.status !== 204) {
    throw new Error(`Changing ignored task suggestions failed with status ${response.status}`);
  }
}
