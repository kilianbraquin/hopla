import {
  ATLASSIAN_HOST_SUFFIX,
  findGithubPullRequest,
  findJiraIssueKey,
  GITHUB_HOST,
  type GithubPullRequestReference,
  pathSegmentsOf,
} from "@hopla/backend/link-addresses";
import { formatDayAndTime } from "@/lib/format";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

export type LinkService = "jira" | "github" | "figma" | "confluence" | "slack";
export type RecognizedLink = { service: LinkService; label: string };
export type GithubPullRequestPart = "review" | "comment";

const FIGMA_HOSTS = ["figma.com", "www.figma.com"];
const GITHUB_REVIEW_HASH = /^#pullrequestreview-\d+$/;
const GITHUB_COMMENT_HASH = /^#(issuecomment-|discussion_r)\d+$/;
const GITHUB_ISSUE_OR_DISCUSSION_NUMBER = /^\d+$/;
const GITHUB_COMMIT_SHA = /^[0-9a-f]{7,40}$/i;
const SHORT_COMMIT_SHA_LENGTH = 7;
// The addresses of the projects and of the teams start with /files, and hold an id or a word where
// the one of a file has its name, as the ones of the community do.
const FIGMA_PAGES_OTHER_THAN_FILES = ["files", "community"];
const SLACK_HOST_SUFFIX = ".slack.com";
const SLACK_APP_HOST = "app.slack.com";
// The id of a message is the time it was sent at: its seconds, then its microseconds.
const SLACK_MESSAGE_ID = /^p(\d{10})\d{6}$/;
const MILLISECONDS_IN_A_SECOND = 1000;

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

export function formatGithubPullRequestReference({
  repository,
  number,
}: GithubPullRequestReference): string {
  return `${repository}#${number}`;
}

function labelGithubRepositoryPage(pageSegments: string[]): string | null {
  const [page, firstSegment, ...otherSegments] = pageSegments;
  if (firstSegment === undefined) {
    return null;
  }
  if (page === "issues" && GITHUB_ISSUE_OR_DISCUSSION_NUMBER.test(firstSegment)) {
    return m.github_issue({ number: firstSegment });
  }
  if (page === "discussions" && GITHUB_ISSUE_OR_DISCUSSION_NUMBER.test(firstSegment)) {
    return m.github_discussion({ number: firstSegment });
  }
  const runId = otherSegments[0];
  if (page === "actions" && firstSegment === "runs" && runId !== undefined) {
    return m.github_run({ id: runId });
  }
  if (page === "commit" && GITHUB_COMMIT_SHA.test(firstSegment)) {
    return m.github_commit({ sha: firstSegment.slice(0, SHORT_COMMIT_SHA_LENGTH) });
  }
  if (page === "releases" && firstSegment === "tag" && otherSegments.length > 0) {
    return m.github_release({ tag: otherSegments.map(decodePathSegment).join("/") });
  }
  // The name of a branch can hold a "/": nothing tells where it ends and where the folder starts.
  if (page === "tree") {
    return [firstSegment, ...otherSegments].map(decodePathSegment).join("/");
  }
  const fileName = otherSegments.at(-1);
  return page === "blob" && fileName !== undefined ? decodePathSegment(fileName) : null;
}

function labelGithubLink(url: string, segments: string[]): string {
  const pullRequest = findGithubPullRequest(url);
  if (pullRequest !== null) {
    return formatGithubPullRequestReference(pullRequest);
  }
  const [owner, repository, ...pageSegments] = segments;
  if (owner === undefined) {
    return "GitHub";
  }
  if (repository === undefined) {
    return owner;
  }
  return labelGithubRepositoryPage(pageSegments) ?? `${owner}/${repository}`;
}

// The address of a file is /design/<file>/<name>, and the one of a branch of a file
// /design/<file>/branch/<branch>/<name>.
function labelFigmaLink(segments: string[]): string {
  const [page, , branchMarkerOrFileName, , branchFileName] = segments;
  if (page === undefined || FIGMA_PAGES_OTHER_THAN_FILES.includes(page)) {
    return "Figma";
  }
  const fileName = branchMarkerOrFileName === "branch" ? branchFileName : branchMarkerOrFileName;
  return fileName === undefined ? "Figma" : decodePathSegment(fileName).replaceAll("-", " ");
}

function labelSlackMessage(messageId: string): string {
  const sentAtInSeconds = SLACK_MESSAGE_ID.exec(messageId)?.[1];
  if (sentAtInSeconds === undefined) {
    return m.slack_message();
  }
  const sentAt = new Date(Number(sentAtInSeconds) * MILLISECONDS_IN_A_SECOND);
  return m.slack_message_sent_at({ dayAndTime: formatDayAndTime(sentAt.toISOString()) });
}

// The address of a channel is /archives/<channel>, the one of a message
// /archives/<channel>/<message> and the one of a file /files/<user>/<file>/<name>.
function labelSlackWorkspacePage(segments: string[]): string | null {
  const [page, ...pageSegments] = segments;
  if (page === "archives" && pageSegments.length === 1) {
    return m.slack_channel();
  }
  const messageId = pageSegments[1];
  if (page === "archives" && messageId !== undefined) {
    return labelSlackMessage(messageId);
  }
  const fileName = pageSegments[2];
  if (page === "files" && fileName !== undefined) {
    return decodePathSegment(fileName);
  }
  return null;
}

function labelSlackAppLink(segments: string[]): string {
  const [page, , channelId, ...channelPageSegments] = segments;
  const isChannel =
    page === "client" && channelId !== undefined && channelPageSegments.length === 0;
  return isChannel ? m.slack_channel() : "Slack";
}

export function recognizeLink(url: string): RecognizedLink | null {
  const jiraIssueKey = findJiraIssueKey(url);
  if (jiraIssueKey !== null) {
    return { service: "jira", label: jiraIssueKey };
  }
  const parsedUrl = new URL(url);
  const segments = pathSegmentsOf(parsedUrl);

  if (parsedUrl.hostname.endsWith(ATLASSIAN_HOST_SUFFIX)) {
    const confluenceLabel = labelConfluenceLink(segments);
    return confluenceLabel === null ? null : { service: "confluence", label: confluenceLabel };
  }
  if (parsedUrl.hostname === GITHUB_HOST) {
    return { service: "github", label: labelGithubLink(url, segments) };
  }
  if (FIGMA_HOSTS.includes(parsedUrl.hostname)) {
    return { service: "figma", label: labelFigmaLink(segments) };
  }
  if (parsedUrl.hostname === SLACK_APP_HOST) {
    return { service: "slack", label: labelSlackAppLink(segments) };
  }
  if (parsedUrl.hostname.endsWith(SLACK_HOST_SUFFIX)) {
    const workspace = parsedUrl.hostname.slice(0, -SLACK_HOST_SUFFIX.length);
    return { service: "slack", label: labelSlackWorkspacePage(segments) ?? workspace };
  }
  return null;
}

export function splitLinkAddress(url: string): { host: string; path: string } {
  const { host, pathname } = new URL(url);
  const readablePath = pathname.split("/").map(decodePathSegment).join("/");
  return { host, path: readablePath === "/" ? "" : readablePath };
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
