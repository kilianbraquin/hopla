import { expect, test } from "vitest";
import { readIssue } from "../../../src/integrations/jira/issues.ts";
import type { JiraCredentials } from "../../../src/integrations/jira/requests.ts";

const CREDENTIALS: JiraCredentials = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
  apiToken: "secret-token",
};

const ISSUE_FIELDS = {
  summary: "Track the watched episodes of a series",
  issuetype: { name: "Story" },
  status: { name: "In Review", statusCategory: { key: "indeterminate" } },
  priority: { name: "High" },
  assignee: {
    displayName: "Ada Lovelace",
    avatarUrls: { "48x48": "https://avatars.acme.test/ada-48.png" },
  },
  parent: { key: "ACME-10", fields: { summary: "Series tracking" } },
  updated: "2026-11-23T10:15:30.123+0100",
};

function answerWithIssue(fields: Record<string, unknown>): typeof fetch {
  return async () => Response.json({ key: "ACME-12", fields });
}

function answerWithStatus(status: number): typeof fetch {
  return async () => new Response(null, { status });
}

test("readIssue asks the site for the fields of the issue it shows", async () => {
  const requests: Request[] = [];

  await readIssue(CREDENTIALS, "ACME-12", async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json({ key: "ACME-12", fields: ISSUE_FIELDS });
  });

  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toBe(
    "https://acme.atlassian.net/rest/api/3/issue/ACME-12?fields=summary,issuetype,status,priority,assignee,parent,updated",
  );
  expect(requests[0]?.headers.get("authorization")).toBe(
    `Basic ${btoa("ada@acme.test:secret-token")}`,
  );
});

test("readIssue returns the issue in the shape the client shows", async () => {
  expect(await readIssue(CREDENTIALS, "ACME-12", answerWithIssue(ISSUE_FIELDS))).toEqual({
    status: "found",
    issue: {
      key: "ACME-12",
      type: "Story",
      summary: "Track the watched episodes of a series",
      status: { name: "In Review", category: "indeterminate" },
      priority: "High",
      assignee: { name: "Ada Lovelace", avatarUrl: "https://avatars.acme.test/ada-48.png" },
      parent: { key: "ACME-10", summary: "Series tracking" },
      updatedAt: "2026-11-23T09:15:30.123Z",
    },
  });
});

test("readIssue returns an issue without priority, assignee or parent", async () => {
  const { priority: _priority, parent: _parent, ...fields } = ISSUE_FIELDS;

  const reading = await readIssue(
    CREDENTIALS,
    "ACME-12",
    answerWithIssue({ ...fields, assignee: null }),
  );

  expect(reading).toMatchObject({
    status: "found",
    issue: { priority: null, assignee: null, parent: null },
  });
});

test.each([
  { status: 401, readingStatus: "refused" },
  { status: 403, readingStatus: "refused" },
  { status: 404, readingStatus: "notFound" },
])("an issue the site answers $status for is $readingStatus", async ({ status, readingStatus }) => {
  expect(await readIssue(CREDENTIALS, "ACME-12", answerWithStatus(status))).toEqual({
    status: readingStatus,
  });
});

test("an issue of a site that cannot be reached is unreachable", async () => {
  const reading = await readIssue(CREDENTIALS, "ACME-12", async () => {
    throw new TypeError("fetch failed");
  });

  expect(reading).toEqual({ status: "unreachable" });
});

test("an answer that says nothing about the issue fails", async () => {
  await expect(readIssue(CREDENTIALS, "ACME-12", answerWithStatus(500))).rejects.toThrow(
    "Jira answered the reading of issue ACME-12 with status 500",
  );
});
