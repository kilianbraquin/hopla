import { expect, test } from "vitest";
import {
  canonicalAddressOf,
  findLinkActivityIntegrationId,
  findGithubPullRequest,
  findJiraIssueKey,
  sharedAddressPartOf,
} from "../../src/links/addresses.ts";

test.each([
  "https://acme.atlassian.net/browse/APP-7",
  "https://acme.atlassian.net/browse/APP-7/",
  "https://acme.atlassian.net/jira/browse/APP-7",
  "https://acme.atlassian.net/browse/APP-7?focusedCommentId=10042",
  "https://acme.atlassian.net/browse/APP-7#comment-10042",
  "https://acme.atlassian.net/browse/app-7",
])("findJiraIssueKey reads the key of %s in upper case", (url) => {
  expect(findJiraIssueKey(url)).toBe("APP-7");
});

test.each([
  ["has no key", "https://acme.atlassian.net/browse"],
  ["holds something else than a key", "https://acme.atlassian.net/browse/roadmap"],
  ["is not the page of an issue", "https://acme.atlassian.net/wiki/spaces/APP/pages/7/APP-7"],
  ["is not on a site of Atlassian", "https://jira.acme.test/browse/APP-7"],
])("findJiraIssueKey finds no key in an address that %s", (_case, url) => {
  expect(findJiraIssueKey(url)).toBeNull();
});

test.each([
  "https://acme.atlassian.net/browse/APP-7?focusedCommentId=10042",
  "https://acme.atlassian.net/jira/browse/APP-7",
  "https://acme.atlassian.net/browse/app-7#comment-10042",
])("canonicalAddressOf gives %s the one address of the page of its issue", (url) => {
  expect(canonicalAddressOf(url)).toBe("https://acme.atlassian.net/browse/APP-7");
});

test("canonicalAddressOf keeps the site of an issue, where the same key names another issue", () => {
  expect(canonicalAddressOf("https://other.atlassian.net/jira/browse/APP-7")).toBe(
    "https://other.atlassian.net/browse/APP-7",
  );
});

test.each([
  "https://github.com/acme/web/pull/12/files",
  "https://github.com/acme/web/pull/12?diff=split",
  "https://github.com/Acme/Web/pull/12#issuecomment-42",
  "https://github.com:443/acme/web/pull/12",
  "https://github.com/acme//web/pull/12",
])("canonicalAddressOf gives %s the one address of the page of its pull request", (url) => {
  expect(canonicalAddressOf(url)).toBe("https://github.com/acme/web/pull/12");
});

test.each([
  "https://github.com/acme/web/issues/12",
  "https://acme.atlassian.net/wiki/spaces/APP/pages/7/Roadmap",
  "https://acme.atlassian.net/browse/roadmap?tab=1",
])("canonicalAddressOf leaves %s as it is", (url) => {
  expect(canonicalAddressOf(url)).toBe(url);
});

test.each([
  ["https://acme.atlassian.net/jira/browse/app-7", "APP-7"],
  ["https://github.com/Acme/Web/pull/12/files", "Web"],
  ["https://github.com/acme/web/issues/12", "https://github.com/acme/web/issues/12"],
])("sharedAddressPartOf gives %s the part every address of its page holds", (url, part) => {
  expect(sharedAddressPartOf(url)).toBe(part);
});

test.each([
  "https://github.com/acme/web/pull/12",
  "https://github.com/acme/web/pull/12/files",
  "https://github.com/acme/web/pull/12?diff=split",
  "https://github.com/acme/web/pull/12#issuecomment-42",
])("findGithubPullRequest reads the pull request of %s", (url) => {
  expect(findGithubPullRequest(url)).toEqual({ owner: "acme", repository: "web", number: 12 });
});

test.each([
  ["leads to an issue", "https://github.com/acme/web/issues/12"],
  ["leads to a repository", "https://github.com/acme/web"],
  ["has no number", "https://github.com/acme/web/pull"],
  ["holds something else than a number", "https://github.com/acme/web/pull/new"],
  ["holds a number no pull request has", "https://github.com/acme/web/pull/0"],
  ["writes its number with a leading zero", "https://github.com/acme/web/pull/012"],
  ["is on another host of GitHub", "https://gist.github.com/acme/web/pull/12"],
  ["is not on GitHub", "https://gitlab.com/acme/web/pull/12"],
])("findGithubPullRequest finds no pull request in an address that %s", (_case, url) => {
  expect(findGithubPullRequest(url)).toBeNull();
});

test.each([
  ["https://github.com/acme/web/pull/12", "github"],
  ["https://github.com/acme/web/issues/12", null],
  ["https://acme.atlassian.net/browse/APP-7", "jira"],
  ["https://acme.atlassian.net/wiki/spaces/APP", null],
])("findLinkActivityIntegrationId gives the integration that follows %s", (url, integrationId) => {
  expect(findLinkActivityIntegrationId(url)).toBe(integrationId);
});
