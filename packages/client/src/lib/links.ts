import {
  ATLASSIAN_HOST_SUFFIX,
  findGithubPullRequest,
  findJiraIssueKey,
  GITHUB_HOST,
  type GithubPullRequestReference,
  pathSegmentsOf,
} from "@hopla/backend/link-addresses";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

export type LinkService = "jira" | "github" | "figma" | "confluence" | "slack";
// The details are what the address tells of the page besides its label, such as the workspace of
// a Slack message.
export type RecognizedLink = {
  url: string;
  service: LinkService;
  label: string;
  details?: string;
};
export type GithubPullRequestPart = "review" | "comment";

const FIGMA_HOSTS = ["figma.com", "www.figma.com"];
const GITHUB_REVIEW_HASH = /^#pullrequestreview-\d+$/;
const GITHUB_COMMENT_HASH = /^#(issuecomment-|discussion_r)\d+$/;
const SLACK_HOST_SUFFIX = ".slack.com";
const SLACK_APP_HOST = "app.slack.com";

// A path written by hand can hold a "%" that starts no escape sequence.
function decodePathSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    if (error instanceof URIError) {
      return segment;
    }
    throw error;
  }
}

// The address of a pull request names the review or the comment it leads to after its "#": a
// comment of the conversation ("issuecomment-") or one on a line of the changes ("discussion_r").
export function findGithubPullRequestPart(url: string): GithubPullRequestPart | null {
  const { hash } = new URL(url);
  if (GITHUB_REVIEW_HASH.test(hash)) {
    return "review";
  }
  return GITHUB_COMMENT_HASH.test(hash) ? "comment" : null;
}

function labelConfluenceLink(segments: string[]): string | null {
  const [product, ...productSegments] = segments;
  if (product !== "wiki") {
    return null;
  }
  const pageTitle = productSegments[4];
  return productSegments[2] === "pages" && pageTitle !== undefined
    ? decodePathSegment(pageTitle.replaceAll("+", " "))
    : "Confluence";
}

function labelGithubLink(url: string, segments: string[]): string {
  const pullRequest = findGithubPullRequest(url);
  if (pullRequest !== null) {
    return `${pullRequest.repository}#${pullRequest.number}`;
  }
  const [owner, repository, page, number] = segments;
  if (owner === undefined || repository === undefined) {
    return "GitHub";
  }
  if (page === "issues" && number !== undefined) {
    return `${repository}#${number}`;
  }
  return `${owner}/${repository}`;
}

function labelFigmaLink(segments: string[]): string {
  const fileName = segments[2];
  return fileName === undefined ? "Figma" : decodePathSegment(fileName).replaceAll("-", " ");
}

// The address of a channel is /archives/<channel>, the one of a message
// /archives/<channel>/<message> and the one of a file /files/<user>/<file>/<name>.
function labelSlackWorkspacePage(segments: string[]): string | null {
  const [page, ...pageSegments] = segments;
  if (page === "archives" && pageSegments.length === 1) {
    return m.slack_channel();
  }
  if (page === "archives" && pageSegments.length === 2) {
    return m.slack_message();
  }
  const fileName = pageSegments[2];
  if (page === "files" && fileName !== undefined) {
    return decodePathSegment(fileName);
  }
  return null;
}

function recognizeSlackWorkspaceLink(
  hostname: string,
  segments: string[],
): Omit<RecognizedLink, "url"> {
  const workspace = hostname.slice(0, -SLACK_HOST_SUFFIX.length);
  const pageLabel = labelSlackWorkspacePage(segments);
  return pageLabel === null
    ? { service: "slack", label: workspace }
    : { service: "slack", label: pageLabel, details: workspace };
}

// The address of a page of the Slack application names its workspace by an id, not by its name.
function recognizeSlackAppLink(segments: string[]): Omit<RecognizedLink, "url"> {
  const [page, , channelId, ...channelPageSegments] = segments;
  const isChannel =
    page === "client" && channelId !== undefined && channelPageSegments.length === 0;
  return isChannel
    ? { service: "slack", label: m.slack_channel(), details: SLACK_APP_HOST }
    : { service: "slack", label: "Slack" };
}

export function recognizeLink(url: string): RecognizedLink | null {
  const jiraIssueKey = findJiraIssueKey(url);
  if (jiraIssueKey !== null) {
    return { url, service: "jira", label: jiraIssueKey };
  }
  const parsedUrl = new URL(url);
  const segments = pathSegmentsOf(parsedUrl);

  if (parsedUrl.hostname.endsWith(ATLASSIAN_HOST_SUFFIX)) {
    const confluenceLabel = labelConfluenceLink(segments);
    return confluenceLabel === null ? null : { url, service: "confluence", label: confluenceLabel };
  }
  if (parsedUrl.hostname === GITHUB_HOST) {
    return { url, service: "github", label: labelGithubLink(url, segments) };
  }
  if (FIGMA_HOSTS.includes(parsedUrl.hostname)) {
    return { url, service: "figma", label: labelFigmaLink(segments) };
  }
  if (parsedUrl.hostname === SLACK_APP_HOST) {
    return { url, ...recognizeSlackAppLink(segments) };
  }
  if (parsedUrl.hostname.endsWith(SLACK_HOST_SUFFIX)) {
    return { url, ...recognizeSlackWorkspaceLink(parsedUrl.hostname, segments) };
  }
  return null;
}

export function splitLinkAddress(url: string): { host: string; path: string } {
  const { host, pathname } = new URL(url);
  return { host, path: pathname === "/" ? "" : pathname };
}

export function formatLinkAddress(url: string): string {
  const { host, path } = splitLinkAddress(url);
  return `${host}${path}`;
}

function compareLinks(firstUrl: string, secondUrl: string): number {
  const isFirstRecognized = recognizeLink(firstUrl) !== null;
  const isSecondRecognized = recognizeLink(secondUrl) !== null;
  if (isFirstRecognized !== isSecondRecognized) {
    return isFirstRecognized ? -1 : 1;
  }
  return firstUrl.localeCompare(secondUrl, getLocale());
}

export function sortLinks(urls: string[]): string[] {
  return urls.toSorted(compareLinks);
}

function findJiraIssueLinks(urls: string[]): { url: string; issueKey: string }[] {
  return urls.flatMap((url) => {
    const issueKey = findJiraIssueKey(url);
    return issueKey === null ? [] : [{ url, issueKey }];
  });
}

function findGithubPullRequestLinks(
  urls: string[],
): { url: string; reference: GithubPullRequestReference }[] {
  return urls.flatMap((url) => {
    const reference = findGithubPullRequest(url);
    return reference === null ? [] : [{ url, reference }];
  });
}

// The links whose page Hopla reads, from Jira or GitHub, while their integration is enabled.
export function useReadLinks(urls: string[]) {
  const isJiraEnabled = useIsIntegrationEnabled("jira");
  const isGithubEnabled = useIsIntegrationEnabled("github");
  return {
    jiraIssueLinks: isJiraEnabled ? findJiraIssueLinks(urls) : [],
    githubPullRequestLinks: isGithubEnabled ? findGithubPullRequestLinks(urls) : [],
  };
}
