import { z } from "zod";
import { isRefusal, type JiraCredentials, requestJira, sendToJira } from "./requests.ts";

const NOT_FOUND = 404;
const ISSUE_FIELDS = [
  "summary",
  "issuetype",
  "status",
  "priority",
  "assignee",
  "parent",
  "updated",
];

export const statusAnswerSchema = z.object({
  name: z.string(),
  statusCategory: z.object({ key: z.enum(["new", "indeterminate", "done", "undefined"]) }),
});

const issueAnswerSchema = z.object({
  key: z.string(),
  fields: z.object({
    summary: z.string(),
    issuetype: z.object({ name: z.string() }),
    status: statusAnswerSchema,
    // A project whose priorities are turned off returns no priority.
    priority: z.object({ name: z.string() }).nullish(),
    assignee: z
      .object({ displayName: z.string(), avatarUrls: z.object({ "48x48": z.url() }) })
      .nullable(),
    parent: z.object({ key: z.string(), fields: z.object({ summary: z.string() }) }).optional(),
    updated: z.string(),
  }),
});

type IssueStatusCategory = z.infer<typeof statusAnswerSchema>["statusCategory"]["key"];
export type IssueStatus = { name: string; category: IssueStatusCategory };

/** @internal */
export type JiraIssue = {
  key: string;
  type: string;
  summary: string;
  status: IssueStatus;
  priority: string | null;
  assignee: { name: string; avatarUrl: string } | null;
  parent: { key: string; summary: string } | null;
  updatedAt: string;
};

export type JiraIssueReading =
  | { status: "found"; issue: JiraIssue }
  | { status: "notFound" | "refused" | "unreachable" };

export async function readIssue(
  credentials: JiraCredentials,
  key: string,
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraIssueReading> {
  const response = await sendToJira(
    credentials,
    {
      method: "GET",
      path: `/rest/api/3/issue/${encodeURIComponent(key)}?fields=${ISSUE_FIELDS.join(",")}`,
    },
    fetchFromJira,
  );
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  // Jira answers with a 404 for an issue that the credentials are not allowed to see as well.
  if (response.status === NOT_FOUND) {
    return { status: "notFound" };
  }
  if (isRefusal(response)) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(`Jira answered the reading of issue ${key} with status ${response.status}`);
  }

  const { key: issueKey, fields } = issueAnswerSchema.parse(await response.json());
  return {
    status: "found",
    issue: {
      key: issueKey,
      type: fields.issuetype.name,
      summary: fields.summary,
      status: { name: fields.status.name, category: fields.status.statusCategory.key },
      priority: fields.priority?.name ?? null,
      assignee:
        fields.assignee === null
          ? null
          : { name: fields.assignee.displayName, avatarUrl: fields.assignee.avatarUrls["48x48"] },
      parent:
        fields.parent === undefined
          ? null
          : { key: fields.parent.key, summary: fields.parent.fields.summary },
      updatedAt: new Date(fields.updated).toISOString(),
    },
  };
}

// Jira returns no more issues than this to a request that asks for several of them.
export const ISSUE_COUNT_PER_REQUEST = 100;

const ASSIGNED_ISSUES_QUERY =
  "assignee = currentUser() AND statusCategory != Done ORDER BY created ASC";

// Jira tells the page that follows with a token, and gives none with the last page.
const assignedIssuesAnswerSchema = z.object({
  issues: z.array(z.object({ key: z.string(), fields: z.object({ summary: z.string() }) })),
  nextPageToken: z.string().optional(),
});

export type JiraAssignedIssuesReading =
  | { status: "found"; issues: { key: string; summary: string }[] }
  | { status: "refused" | "unreachable" };

export async function readAssignedIssues(
  credentials: JiraCredentials,
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraAssignedIssuesReading> {
  const issues: { key: string; summary: string }[] = [];
  let pageToken: string | undefined;
  do {
    const search = new URLSearchParams({
      jql: ASSIGNED_ISSUES_QUERY,
      fields: "summary",
      maxResults: String(ISSUE_COUNT_PER_REQUEST),
      ...(pageToken !== undefined && { nextPageToken: pageToken }),
    });
    const pageReading = await requestJira(
      credentials,
      {
        method: "GET",
        path: `/rest/api/3/search/jql?${search}`,
        description: "the search of the assigned issues",
        answerSchema: assignedIssuesAnswerSchema,
      },
      fetchFromJira,
    );
    if (pageReading.status !== "found") {
      return pageReading;
    }

    const page = pageReading.answer;
    for (const { key, fields } of page.issues) {
      issues.push({ key, summary: fields.summary });
    }
    pageToken = page.nextPageToken;
  } while (pageToken !== undefined);
  return { status: "found", issues };
}
