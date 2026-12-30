import { beforeEach, expect, test } from "vitest";
import {
  ignoreTaskSuggestions,
  listTaskSuggestions,
  markTaskSuggestionsSeen,
  replaceTaskSuggestions,
  restoreTaskSuggestions,
} from "../../src/actions/task-suggestions.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { updateSettings } from "../../src/actions/settings.ts";
import type { Database } from "../../src/database/client.ts";
import { openTestDatabase } from "../test-database.ts";

const ACTOR_ID = "agent-00000001";
const EXPORT_ISSUE_URL = "https://acme.atlassian.net/browse/APP-7";
const LOGIN_ISSUE_URL = "https://acme.atlassian.net/browse/APP-8";
const EXPORT_SUGGESTION = { url: EXPORT_ISSUE_URL, title: "Export the invoices" };
const LOGIN_SUGGESTION = { url: LOGIN_ISSUE_URL, title: "Fix the login redirect" };
const EXPORT_PULL_REQUEST_URL = "https://github.com/acme/app/pull/12";
const EXPORT_PULL_REQUEST_SUGGESTION = { url: EXPORT_PULL_REQUEST_URL, title: "Add the export" };

let database: Database;

function suggestedUrls(): string[] {
  return listTaskSuggestions(database).map((suggestion) => suggestion.url);
}

function seenUrls(): string[] {
  return listTaskSuggestions(database)
    .filter((suggestion) => suggestion.seen)
    .map((suggestion) => suggestion.url);
}

beforeEach(() => {
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["jira", "github"] });
});

test("the suggestions of an integration are listed, the most recently made first", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  expect(listTaskSuggestions(database)).toEqual([
    { ...LOGIN_SUGGESTION, integrationId: "jira", seen: false },
    { ...EXPORT_SUGGESTION, integrationId: "jira", seen: false },
  ]);
});

test("a suggestion that is no longer made is removed", () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [LOGIN_SUGGESTION] });

  expect(suggestedUrls()).toEqual([LOGIN_ISSUE_URL]);
});

test("an integration that suggests nothing removes its suggestions alone", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  replaceTaskSuggestions(database, {
    integrationId: "github",
    suggestions: [EXPORT_PULL_REQUEST_SUGGESTION],
  });

  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [] });

  expect(suggestedUrls()).toEqual([EXPORT_PULL_REQUEST_URL]);
});

test("a suggestion made again takes its new title", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [{ url: EXPORT_ISSUE_URL, title: "Export the invoices as CSV" }],
  });

  expect(listTaskSuggestions(database)).toMatchObject([{ title: "Export the invoices as CSV" }]);
});

test("a suggestion whose URL is the link of a task is not listed", () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  createTask(database, { actorId: ACTOR_ID, title: "Export", links: [EXPORT_ISSUE_URL] });

  expect(suggestedUrls()).toEqual([LOGIN_ISSUE_URL]);
});

test.each([
  "https://acme.atlassian.net/browse/APP-7?focusedCommentId=10042",
  "https://acme.atlassian.net/jira/browse/APP-7",
  "https://acme.atlassian.net/browse/app-7",
])("a suggestion is not listed once a task has the link %s to its issue", (linkUrl) => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  createTask(database, { actorId: ACTOR_ID, title: "Export", links: [linkUrl] });

  expect(suggestedUrls()).toEqual([LOGIN_ISSUE_URL]);
});

test.each([
  "https://github.com/acme/app/pull/12/files",
  "https://github.com/Acme/App/pull/12#discussion_r42",
  "https://github.com:443/acme/app/pull/12",
  "https://github.com/acme//app/pull/12",
])("a suggestion is not listed once a task has the link %s to its pull request", (linkUrl) => {
  replaceTaskSuggestions(database, {
    integrationId: "github",
    suggestions: [EXPORT_PULL_REQUEST_SUGGESTION],
  });

  createTask(database, { actorId: ACTOR_ID, title: "Review the export", links: [linkUrl] });

  expect(suggestedUrls()).toEqual([]);
});

test("a link to another pull request whose number starts the same keeps the suggestion listed", () => {
  replaceTaskSuggestions(database, {
    integrationId: "github",
    suggestions: [EXPORT_PULL_REQUEST_SUGGESTION],
  });

  createTask(database, {
    actorId: ACTOR_ID,
    title: "Review the login",
    links: ["https://github.com/acme/app/pull/123"],
  });

  expect(suggestedUrls()).toEqual([EXPORT_PULL_REQUEST_URL]);
});

test("a link to the same issue key of another site keeps the suggestion listed", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  createTask(database, {
    actorId: ACTOR_ID,
    title: "Export",
    links: ["https://other.atlassian.net/browse/APP-7"],
  });

  expect(suggestedUrls()).toEqual([EXPORT_ISSUE_URL]);
});

test("the link of an archived task keeps its suggestion out of the list", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  createTask(database, {
    actorId: ACTOR_ID,
    title: "Export",
    status: "DONE",
    links: [EXPORT_ISSUE_URL],
  });

  expect(suggestedUrls()).toEqual([]);
});

test("an ignored suggestion is not listed, even once it is made again", () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  ignoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  expect(suggestedUrls()).toEqual([LOGIN_ISSUE_URL]);
});

test("a restored suggestion is listed again", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  ignoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });

  restoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });

  expect(suggestedUrls()).toEqual([EXPORT_ISSUE_URL]);
});

test("an ignored suggestion that stops being made is listed once it is made again", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  ignoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [] });

  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  expect(suggestedUrls()).toEqual([EXPORT_ISSUE_URL]);
});

test("a suggestion marked as seen stays seen once it is made again, unlike a new one", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  markTaskSuggestionsSeen(database, { urls: [EXPORT_ISSUE_URL] });
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });

  expect(suggestedUrls()).toEqual([LOGIN_ISSUE_URL, EXPORT_ISSUE_URL]);
  expect(seenUrls()).toEqual([EXPORT_ISSUE_URL]);
});

test("a seen suggestion that stops being made is not seen once it is made again", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  markTaskSuggestionsSeen(database, { urls: [EXPORT_ISSUE_URL] });
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [] });

  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  expect(suggestedUrls()).toEqual([EXPORT_ISSUE_URL]);
  expect(seenUrls()).toEqual([]);
});

test("a seen suggestion stays seen once it is ignored then restored", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  markTaskSuggestionsSeen(database, { urls: [EXPORT_ISSUE_URL] });

  ignoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });
  restoreTaskSuggestions(database, { urls: [EXPORT_ISSUE_URL] });

  expect(seenUrls()).toEqual([EXPORT_ISSUE_URL]);
});

test("a disabled integration suggests nothing of what it suggested", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });

  updateSettings(database, { enabledIntegrations: ["github"] });

  expect(suggestedUrls()).toEqual([]);
});

test("an integration whose suggestions are disabled suggests nothing, and the other one still does", () => {
  replaceTaskSuggestions(database, { integrationId: "jira", suggestions: [EXPORT_SUGGESTION] });
  replaceTaskSuggestions(database, {
    integrationId: "github",
    suggestions: [EXPORT_PULL_REQUEST_SUGGESTION],
  });

  updateSettings(database, {
    enabledTaskSuggestionKinds: { jira: [], github: ["reviewRequestedPullRequests"] },
  });

  expect(suggestedUrls()).toEqual([EXPORT_PULL_REQUEST_URL]);
});

test("suggestions enabled again are listed as they were, without the ignored ones", () => {
  replaceTaskSuggestions(database, {
    integrationId: "jira",
    suggestions: [EXPORT_SUGGESTION, LOGIN_SUGGESTION],
  });
  markTaskSuggestionsSeen(database, { urls: [EXPORT_ISSUE_URL] });
  ignoreTaskSuggestions(database, { urls: [LOGIN_ISSUE_URL] });

  updateSettings(database, {
    enabledTaskSuggestionKinds: { jira: [], github: ["reviewRequestedPullRequests"] },
  });
  updateSettings(database, {
    enabledTaskSuggestionKinds: {
      jira: ["assignedIssues"],
      github: ["reviewRequestedPullRequests"],
    },
  });

  expect(suggestedUrls()).toEqual([EXPORT_ISSUE_URL]);
  expect(seenUrls()).toEqual([EXPORT_ISSUE_URL]);
});
