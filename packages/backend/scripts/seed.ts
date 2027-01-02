import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { mock } from "node:test";
import { createActorId } from "../src/actions/actors.ts";
import { listFollowedLinks } from "../src/actions/followed-links.ts";
import { updateJiraConnection } from "../src/actions/jira-connection.ts";
import { recordLinkEvents } from "../src/actions/link-events.ts";
import { addLink } from "../src/actions/links.ts";
import { createProject } from "../src/actions/projects.ts";
import type { WaitingFor } from "../src/actions/schemas.ts";
import { findTasks } from "../src/actions/search-queries.ts";
import { updateSettings } from "../src/actions/settings.ts";
import { createTag } from "../src/actions/tags.ts";
import { registerTaskActor } from "../src/actions/task-actors.ts";
import { replaceTaskSuggestions } from "../src/actions/task-suggestions.ts";
import { createTask, updateTask } from "../src/actions/tasks.ts";
import { openDatabase, type Database } from "../src/database/client.ts";
import { toLocalIsoDay } from "../src/local-iso-day.ts";
import { backOffice } from "./seed-data/back-office.ts";
import { assignedIssues, reviewRequestedPullRequests } from "./seed-data/inbox.ts";
import { JIRA_SITE, JIRA_TICKETS_URL } from "./seed-data/jira-site.ts";
import { marketingSite } from "./seed-data/marketing-site.ts";
import { mobileApp } from "./seed-data/mobile-app.ts";
import { tasksWithoutProject } from "./seed-data/no-project.ts";
import { storefront } from "./seed-data/storefront.ts";
import { workingDirectoriesByProjectName } from "./seed-data/working-directories.ts";
import {
  recentSessions,
  type SeedRecentSession,
  type SeedTaskChange,
} from "./seed-data/recent-sessions.ts";
import type { SeedTask } from "./seed-data/seed-project.ts";

const SEED_PROJECTS = [storefront, mobileApp, marketingSite, backOffice];
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;
const MINUTE_IN_MILLISECONDS = 60 * 1000;

const databasePath = process.env.HOPLA_DATABASE_PATH;
if (databasePath === undefined || databasePath === "") {
  throw new Error("HOPLA_DATABASE_PATH is not set");
}
if (existsSync(databasePath)) {
  throw new Error(`${databasePath} already exists: delete it to seed a new database`);
}

const seedTime = Date.now();

function registerCodingSession(database: Database): string {
  return createActorId(database, { tool: "claude-code", sessionId: randomUUID() });
}

const tagIdsByName = new Map<string, number>();

function findOrCreateTag(database: Database, actorId: string, name: string): number {
  const tagId = tagIdsByName.get(name) ?? createTag(database, { actorId, name });
  tagIdsByName.set(name, tagId);
  return tagId;
}

const taskIdsByJiraKey = new Map<string, number>();

// The descriptions name a task by the key of its ticket: its id depends on the order of the seed.
function resolveTaskReferences(description: string): string {
  return description.replaceAll(/Hopla#([A-Z]+-\d+)/g, (_reference, jiraKey: string) => {
    const taskId = taskIdsByJiraKey.get(jiraKey);
    if (taskId === undefined) {
      throw new Error(`No task seeded before this description has the ticket ${jiraKey}`);
    }
    return `Hopla#${taskId}`;
  });
}

function toWaitingFor(
  database: Database,
  { waitingForDateInDays, waitingForTaskTitles, linkEventsDuringWait }: SeedTask,
): WaitingFor | undefined {
  if (linkEventsDuringWait !== undefined) {
    return { kind: "linkActivity" };
  }
  if (waitingForTaskTitles !== undefined) {
    const taskIds = waitingForTaskTitles.map((title) => findSeededTask(database, title).id);
    return { kind: "tasks", taskIds };
  }
  if (waitingForDateInDays === undefined) {
    return undefined;
  }
  const date = new Date(seedTime);
  date.setDate(date.getDate() + waitingForDateInDays);
  return { kind: "date", date: toLocalIsoDay(date) };
}

function linksOf({ jiraKey, links = [] }: SeedTask): string[] {
  return jiraKey === undefined ? links : [`${JIRA_TICKETS_URL}/${jiraKey}`, ...links];
}

function seedLinkEvents(database: Database, task: SeedTask): void {
  const { title, linkEventsDuringWait = [] } = task;
  if (linkEventsDuringWait.length === 0) {
    return;
  }
  const followedLink = (["github", "jira"] as const)
    .flatMap((integrationId) => listFollowedLinks(database, { integrationId }))
    .find(({ url }) => linksOf(task).includes(url));
  if (followedLink === undefined) {
    throw new Error(`The task "${title}" has no link to follow`);
  }
  const { linkId, followedSince, lastReadPosition } = followedLink;
  recordLinkEvents(database, {
    linkId,
    followedSince,
    lastReadPosition,
    events: linkEventsDuringWait.map(({ occurredHoursAgo, ...linkEvent }, index) => ({
      ...linkEvent,
      externalId: `seed-${index}`,
      occurredAt: new Date(seedTime - occurredHoursAgo * HOUR_IN_MILLISECONDS),
    })),
  });
}

function seedTask(
  database: Database,
  projectId: number | undefined,
  task: SeedTask,
  taskIndex: number,
) {
  const timeOfDayOffset = ((taskIndex * 47) % 360) * MINUTE_IN_MILLISECONDS;
  const createdAt = seedTime - task.createdDaysAgo * DAY_IN_MILLISECONDS - timeOfDayOffset;
  const updatedAt =
    seedTime - (task.updatedDaysAgo ?? task.createdDaysAgo) * DAY_IN_MILLISECONDS - timeOfDayOffset;

  mock.timers.setTime(createdAt);
  const creatorId = registerCodingSession(database);
  const followerId = registerCodingSession(database);
  const taskId = createTask(database, {
    actorId: creatorId,
    title: task.title,
    description:
      task.description === undefined ? undefined : resolveTaskReferences(task.description),
    status: task.status === "BACKLOG" ? "BACKLOG" : "NEXT",
    links: linksOf(task),
    projectId,
    parentTaskId:
      task.parentTaskTitle === undefined
        ? undefined
        : findSeededTask(database, task.parentTaskTitle).id,
    tagIds: (task.tags ?? []).map((name) => findOrCreateTag(database, creatorId, name)),
  });

  if (task.jiraKey !== undefined) {
    taskIdsByJiraKey.set(task.jiraKey, taskId);
  }

  const followUps: (() => void)[] = [];
  if (task.status === "IN_PROGRESS" || task.status === "WAITING" || task.status === "DONE") {
    followUps.push(() =>
      updateTask(database, { actorId: creatorId, taskId, status: "IN_PROGRESS" }),
    );
  }
  if (task.status === "WAITING" || task.status === "DONE" || task.status === "CANCELED") {
    followUps.push(() =>
      updateTask(database, {
        actorId: followerId,
        taskId,
        status: task.status,
        waitingFor: toWaitingFor(database, task),
      }),
    );
  }

  followUps.forEach((followUp, index) => {
    const progress = (index + 1) / followUps.length;
    mock.timers.setTime(Math.round(createdAt + progress * (updatedAt - createdAt)));
    followUp();
  });
  seedLinkEvents(database, task);
}

function findSeededTask(database: Database, taskTitle: string) {
  const task = findTasks(database, { query: taskTitle }).find(
    (candidate) => candidate.title === taskTitle,
  );
  if (task === undefined) {
    throw new Error(`No seeded task is titled "${taskTitle}"`);
  }
  return task;
}

function applyTaskChange(database: Database, actorId: string, change: SeedTaskChange): void {
  const task = findSeededTask(database, change.taskTitle);
  // A change dates its task with the time of the session: a session older than the last change of
  // the task would move its modification date back.
  const sessionStart = new Date();
  if (task.updatedAt.getTime() > sessionStart.getTime()) {
    throw new Error(
      `The session started on ${sessionStart.toISOString()} changes "${change.taskTitle}", which was last modified on ${task.updatedAt.toISOString()}`,
    );
  }
  const taskId = task.id;

  if (change.status !== undefined) {
    updateTask(database, { actorId, taskId, status: change.status });
  }
  for (const url of change.addedLinks ?? []) {
    addLink(database, { actorId, taskId, url });
  }
}

function findSeededProjectId(
  projectIdsByName: ReadonlyMap<string, number>,
  projectName: string,
): number {
  const projectId = projectIdsByName.get(projectName);
  if (projectId === undefined) {
    throw new Error(`No seeded project is named "${projectName}"`);
  }
  return projectId;
}

function seedWorkingDirectories(database: Database, projectIdsByName: ReadonlyMap<string, number>) {
  updateSettings(database, {
    workingDirectoriesByProjectId: Object.fromEntries(
      Object.entries(workingDirectoriesByProjectName).map(([projectName, workingDirectories]) => [
        findSeededProjectId(projectIdsByName, projectName),
        workingDirectories,
      ]),
    ),
  });
}

function seedRecentSession(
  database: Database,
  projectIdsByName: ReadonlyMap<string, number>,
  session: SeedRecentSession,
) {
  mock.timers.setTime(seedTime - session.startedHoursAgo * HOUR_IN_MILLISECONDS);
  const actorId = registerCodingSession(database);

  for (const { projectName, ...task } of session.collectedTasks ?? []) {
    const projectId =
      projectName === undefined ? undefined : findSeededProjectId(projectIdsByName, projectName);
    createTask(database, { ...task, actorId, projectId });
  }
  for (const change of session.taskChanges ?? []) {
    applyTaskChange(database, actorId, change);
  }
  for (const taskTitle of session.registeredTaskTitles ?? []) {
    registerTaskActor(database, { actorId, taskId: findSeededTask(database, taskTitle).id });
  }
}

// The integrations are disabled in a seeded database: what they would have suggested is listed once
// they are enabled, as is what happened on the links that they follow. Jira follows the ones of the
// connected site alone, hence a connection, without a token as the keychain is the one of the user.
function seedInbox(database: Database) {
  updateJiraConnection(database, { site: JIRA_SITE, email: "demo@example.com" });
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: assignedIssues.map(({ key, summary }) => ({
      url: `${JIRA_TICKETS_URL}/${key}`,
      title: summary,
    })),
  });
  replaceTaskSuggestions(database, {
    integrationId: "github",
    suggestions: reviewRequestedPullRequests,
  });
}

mkdirSync(dirname(databasePath), { recursive: true });
const database = openDatabase(databasePath);

// Actions date the changes of a task with the current time: the clock is moved so that the
// dates of the tasks spread over the past weeks instead of the second of the seed.
mock.timers.enable({ apis: ["Date"], now: seedTime });
const projectCreatorId = registerCodingSession(database);
const projectIdsByName = new Map<string, number>();
let taskCount = 0;
for (const project of SEED_PROJECTS) {
  const projectId = createProject(database, {
    actorId: projectCreatorId,
    name: project.name,
    description: project.description,
    color: project.color,
  });
  projectIdsByName.set(project.name, projectId);
  for (const task of project.tasks) {
    seedTask(database, projectId, task, taskCount);
    taskCount += 1;
  }
}
for (const task of tasksWithoutProject) {
  seedTask(database, undefined, task, taskCount);
  taskCount += 1;
}
for (const session of recentSessions) {
  seedRecentSession(database, projectIdsByName, session);
}
seedWorkingDirectories(database, projectIdsByName);
seedInbox(database);
mock.timers.reset();

console.log(
  `Seeded ${taskCount} tasks, ${tasksWithoutProject.length} of them without a project, ${SEED_PROJECTS.length} projects, ${tagIdsByName.size} tags and ${recentSessions.length} recent sessions into ${databasePath}`,
);
