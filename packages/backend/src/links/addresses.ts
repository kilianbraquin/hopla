import type { GithubPullRequestReference } from "../integrations/github/pull-requests.ts";

export type { GithubPullRequestReference };

export const GITHUB_HOST = "github.com";
// Jira and Confluence share the sites of Atlassian.
export const ATLASSIAN_HOST_SUFFIX = ".atlassian.net";
const JIRA_ISSUE_KEY = /^[A-Za-z][A-Za-z0-9_]*-\d+$/;
const PULL_REQUEST_NUMBER = /^[1-9]\d*$/;

export function pathSegmentsOf(url: URL): string[] {
  return url.pathname.split("/").filter((segment) => segment !== "");
}

// The address of a Jira ticket is /browse/<key> or /jira/browse/<key>.
function findJiraBrowsePageKey(segments: string[]): string | undefined {
  const [page, key] = segments[0] === "jira" ? segments.slice(1) : segments;
  return page === "browse" ? key : undefined;
}

export function findJiraIssueKey(url: string): string | null {
  const parsedUrl = new URL(url);
  if (!parsedUrl.hostname.endsWith(ATLASSIAN_HOST_SUFFIX)) {
    return null;
  }
  const issueKey = findJiraBrowsePageKey(pathSegmentsOf(parsedUrl));
  // Jira writes a key in upper case, and reads it in either case from an address.
  return issueKey !== undefined && JIRA_ISSUE_KEY.test(issueKey) ? issueKey.toUpperCase() : null;
}

// Several addresses lead to the page of a Jira issue: its key in either case, under /jira or
// not, with a query or a hash. This is the one address they share, and any other address is
// its own.
export function canonicalAddressOf(url: string): string {
  const issueKey = findJiraIssueKey(url);
  return issueKey === null ? url : `https://${new URL(url).hostname}/browse/${issueKey}`;
}

// Every address of the page of a Jira issue contains its key, whatever its case, and any other page
// has its URL as its one address: a link that contains neither does not lead to the page of the URL.
export function jiraIssueKeyOrUrl(url: string): string {
  return findJiraIssueKey(url) ?? url;
}

export function findGithubPullRequest(url: string): GithubPullRequestReference | null {
  const parsedUrl = new URL(url);
  const [owner, repository, page, number] = pathSegmentsOf(parsedUrl);
  if (parsedUrl.hostname !== GITHUB_HOST || page !== "pull") {
    return null;
  }
  if (owner === undefined || repository === undefined || number === undefined) {
    return null;
  }
  return PULL_REQUEST_NUMBER.test(number) ? { owner, repository, number: Number(number) } : null;
}
