import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { mock } from "node:test";
import { createActorId } from "../src/actions/actors.ts";
import { listActiveTaskLinks, recordLinkObservations } from "../src/actions/link-observations.ts";
import { addLink } from "../src/actions/links.ts";
import { createProject } from "../src/actions/projects.ts";
import { findTasks } from "../src/actions/search-queries.ts";
import { updateSettings } from "../src/actions/settings.ts";
import { addSubtasks, checkSubtask, removeSubtask } from "../src/actions/subtasks.ts";
import { createTag } from "../src/actions/tags.ts";
import { registerTaskActor } from "../src/actions/task-actors.ts";
import { getTask } from "../src/actions/task-queries.ts";
import { replaceTaskSuggestions } from "../src/actions/task-suggestions.ts";
import { createTask, updateTask } from "../src/actions/tasks.ts";
import { openDatabase, type Database } from "../src/database/client.ts";
import { backOffice } from "./seed-data/back-office.ts";
import {
  assignedIssues,
  linkChecksChanges,
  linkCommentsChanges,
  linkStatusChanges,
  reviewRequestedPullRequests,
} from "./seed-data/inbox.ts";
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
const JIRA_TICKETS = "https://hopla-demo.atlassian.net/browse";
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

function seedTask(
  database: Database,
  projectId: number | undefined,
  task: SeedTask,
  taskIndex: number,
) {
  const subtasks = task.subtasks ?? [];
  const ticketLinks = task.jiraKey === undefined ? [] : [`${JIRA_TICKETS}/${task.jiraKey}`];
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
    description: task.description,
    subtasks: subtasks.map((subtask) => subtask.title),
    links: [...ticketLinks, ...(task.links ?? [])],
    projectId,
    tagIds: (task.tags ?? []).map((name) => findOrCreateTag(database, creatorId, name)),
  });

  const followUps: (() => void)[] = [];
  if (task.status !== "TODO" && task.status !== "CANCELED") {
    followUps.push(() =>
      updateTask(database, { actorId: creatorId, taskId, status: "IN_PROGRESS" }),
    );
  }
  for (const subtask of getTask(database, { taskId }).subtasks) {
    if (subtasks[subtask.position]?.checked === true) {
      followUps.push(() => checkSubtask(database, { actorId: followerId, subtaskId: subtask.id }));
    }
  }
  if (task.status !== "TODO" && task.status !== "IN_PROGRESS") {
    followUps.push(() =>
      updateTask(database, { actorId: followerId, taskId, status: task.status }),
    );
  }

  followUps.forEach((followUp, index) => {
    const progress = (index + 1) / followUps.length;
    mock.timers.setTime(Math.round(createdAt + progress * (updatedAt - createdAt)));
    followUp();
  });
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
  // Entries are read in the order of their ids and shown in the order of their dates: a
  // session dated before the last entry of a task would bring the two orders apart.
  const sessionStart = new Date();
  if (task.updatedAt.getTime() > sessionStart.getTime()) {
    throw new Error(
      `The session started on ${sessionStart.toISOString()} changes "${change.taskTitle}", whose last entry is dated ${task.updatedAt.toISOString()}`,
    );
  }
  const taskId = task.id;

  if (change.status !== undefined) {
    updateTask(database, { actorId, taskId, status: change.status });
  }
  const subtaskIdOf = (title: string): number => {
    const { subtasks } = getTask(database, { taskId });
    const subtask = subtasks.find((candidate) => candidate.title === title);
    if (subtask === undefined) {
      throw new Error(`"${change.taskTitle}" has no subtask titled "${title}"`);
    }
    return subtask.id;
  };
  for (const title of change.checkedSubtasks ?? []) {
    checkSubtask(database, { actorId, subtaskId: subtaskIdOf(title) });
  }
  for (const title of change.removedSubtasks ?? []) {
    removeSubtask(database, { actorId, subtaskId: subtaskIdOf(title) });
  }
  if (change.addedSubtasks !== undefined) {
    addSubtasks(database, { actorId, taskId, titles: change.addedSubtasks });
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

// The integrations are disabled in a seeded database: what they would have observed and
// suggested is listed once they are enabled.
function seedInbox(database: Database) {
  const activeTaskLinks = listActiveTaskLinks(database);
  function findSeededLinkId(url: string): number {
    const link = activeTaskLinks.find((activeTaskLink) => activeTaskLink.url === url);
    if (link === undefined) {
      throw new Error(`No seeded active task has the link ${url}`);
    }
    return link.id;
  }
  function seedTimeBefore(hoursAgo: number): number {
    return Math.round(seedTime - hoursAgo * HOUR_IN_MILLISECONDS);
  }

  for (const { url, seenStatus, status, changedHoursAgo } of linkStatusChanges) {
    const linkId = findSeededLinkId(url);
    for (const value of [seenStatus, status]) {
      mock.timers.setTime(seedTimeBefore(changedHoursAgo));
      recordLinkObservations(database, { observations: [{ linkId, kind: "status", value }] });
    }
  }
  for (const { url, service, seenCommentHoursAgo, commentHoursAgo } of linkCommentsChanges) {
    const linkId = findSeededLinkId(url);
    for (const hoursAgo of [seenCommentHoursAgo, commentHoursAgo]) {
      const latestUnansweredCommentAt =
        hoursAgo === null ? null : new Date(seedTimeBefore(hoursAgo)).toISOString();
      mock.timers.setTime(seedTimeBefore(commentHoursAgo));
      recordLinkObservations(database, {
        observations: [{ linkId, kind: "comments", value: { service, latestUnansweredCommentAt } }],
      });
    }
  }
  for (const { url, seenChecks, checks, changedHoursAgo } of linkChecksChanges) {
    const linkId = findSeededLinkId(url);
    for (const value of [seenChecks, checks]) {
      mock.timers.setTime(seedTimeBefore(changedHoursAgo));
      recordLinkObservations(database, { observations: [{ linkId, kind: "checks", value }] });
    }
  }
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: assignedIssues.map(({ key, summary }) => ({
      url: `${JIRA_TICKETS}/${key}`,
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
// The sample database is the one of a user who is set up, who has hidden the guide.
updateSettings(database, { isGettingStartedGuideHidden: true });
seedInbox(database);
mock.timers.reset();

console.log(
  `Seeded ${taskCount} tasks, ${tasksWithoutProject.length} of them without a project, ${SEED_PROJECTS.length} projects, ${tagIdsByName.size} tags and ${recentSessions.length} recent sessions into ${databasePath}`,
);
