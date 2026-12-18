import { expect, test } from "vitest";
import { readIssueObservations } from "../../../src/integrations/jira/issue-observations.ts";
import type { JiraCredentials } from "../../../src/integrations/jira/requests.ts";

const CREDENTIALS: JiraCredentials = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
  apiToken: "secret-token",
};
const ACCOUNT_ID = "account-of-ada";
const IN_REVIEW = { name: "In Review", category: "indeterminate" } as const;

type JiraComment = { accountId?: string; accountType?: string; created: string };
type JiraIssue = { key: string; comments?: JiraComment[] };
type JiraRequest = { method: string; path: string; body: unknown };

// Answers as a site that holds these issues, and keeps the requests it was asked.
function answerAsSite(issues: JiraIssue[], requests: JiraRequest[] = []): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init);
    const path = new URL(request.url).pathname;
    if (path === "/rest/api/3/myself") {
      requests.push({ method: request.method, path, body: null });
      return Response.json({ accountId: ACCOUNT_ID });
    }
    const body = (await request.json()) as { issueIdsOrKeys: string[] };
    requests.push({ method: request.method, path, body });
    return Response.json({
      issues: issues
        .filter(({ key }) => body.issueIdsOrKeys.includes(key))
        .map(({ key, comments = [] }) => ({
          key,
          fields: {
            status: { name: IN_REVIEW.name, statusCategory: { key: IN_REVIEW.category } },
            comment: {
              comments: comments.map(({ accountId, accountType = "atlassian", created }) => ({
                author: accountId === undefined ? undefined : { accountId, accountType },
                created,
              })),
            },
          },
        })),
    });
  };
}

async function readLatestUnansweredCommentAt(
  comments: JiraComment[],
): Promise<string | null | undefined> {
  const reading = await readIssueObservations(
    CREDENTIALS,
    ["ACME-12"],
    answerAsSite([{ key: "ACME-12", comments }]),
  );
  return reading.status === "found"
    ? reading.issueObservations[0]?.latestUnansweredCommentAt
    : undefined;
}

test("readIssueObservations asks the site for the account, then for the status and the comments of every issue in one request", async () => {
  const requests: Request[] = [];

  await readIssueObservations(CREDENTIALS, ["ACME-12", "ACME-13"], async (input, init) => {
    const request = new Request(input, init);
    requests.push(request);
    return new URL(request.url).pathname === "/rest/api/3/myself"
      ? Response.json({ accountId: ACCOUNT_ID })
      : Response.json({ issues: [] });
  });

  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
    "GET https://acme.atlassian.net/rest/api/3/myself",
    "POST https://acme.atlassian.net/rest/api/3/issue/bulkfetch",
  ]);
  expect(requests[1]?.headers.get("authorization")).toBe(
    `Basic ${btoa("ada@acme.test:secret-token")}`,
  );
  expect(await requests[1]?.json()).toEqual({
    issueIdsOrKeys: ["ACME-12", "ACME-13"],
    fields: ["status", "comment"],
  });
});

test("readIssueObservations returns the status and the latest unanswered comment of every issue", async () => {
  const reading = await readIssueObservations(
    CREDENTIALS,
    ["ACME-12", "ACME-13"],
    answerAsSite([
      { key: "ACME-12" },
      {
        key: "ACME-13",
        comments: [{ accountId: "account-of-grace", created: "2026-03-01T10:30:00.000+0100" }],
      },
    ]),
  );

  expect(reading).toEqual({
    status: "found",
    issueObservations: [
      { key: "ACME-12", status: IN_REVIEW, latestUnansweredCommentAt: null },
      { key: "ACME-13", status: IN_REVIEW, latestUnansweredCommentAt: "2026-03-01T09:30:00.000Z" },
    ],
  });
});

test("the latest comment of someone else is unanswered", async () => {
  expect(
    await readLatestUnansweredCommentAt([
      { accountId: "account-of-grace", created: "2026-03-01T08:00:00.000+0100" },
      { accountId: ACCOUNT_ID, created: "2026-03-01T08:30:00.000+0100" },
      { accountId: "account-of-grace", created: "2026-03-01T09:00:00.000+0100" },
    ]),
  ).toBe("2026-03-01T08:00:00.000Z");
});

test("a comment of the account of the credentials answers the comments before it", async () => {
  expect(
    await readLatestUnansweredCommentAt([
      { accountId: "account-of-grace", created: "2026-03-01T08:00:00.000+0100" },
      { accountId: ACCOUNT_ID, created: "2026-03-01T08:30:00.000+0100" },
    ]),
  ).toBeNull();
});

test("a comment of an application is left out", async () => {
  expect(
    await readLatestUnansweredCommentAt([
      { accountId: "account-of-grace", created: "2026-03-01T08:00:00.000+0100" },
      {
        accountId: "account-of-automation",
        accountType: "app",
        created: "2026-03-01T09:00:00.000+0100",
      },
    ]),
  ).toBe("2026-03-01T07:00:00.000Z");
});

test("a comment without an author is unanswered", async () => {
  expect(await readLatestUnansweredCommentAt([{ created: "2026-03-01T08:00:00.000+0100" }])).toBe(
    "2026-03-01T07:00:00.000Z",
  );
});

test("an issue without a comment has no unanswered comment", async () => {
  expect(await readLatestUnansweredCommentAt([])).toBeNull();
});

test("readIssueObservations leaves out the issues the credentials cannot see", async () => {
  const reading = await readIssueObservations(
    CREDENTIALS,
    ["ACME-12", "ACME-13"],
    answerAsSite([{ key: "ACME-12" }]),
  );

  expect(reading).toEqual({
    status: "found",
    issueObservations: [{ key: "ACME-12", status: IN_REVIEW, latestUnansweredCommentAt: null }],
  });
});

test("more issues than a request takes are asked for in several requests", async () => {
  const keys = Array.from({ length: 101 }, (_, index) => `ACME-${index + 1}`);
  const requests: JiraRequest[] = [];

  const reading = await readIssueObservations(
    CREDENTIALS,
    keys,
    answerAsSite(
      keys.map((key) => ({ key })),
      requests,
    ),
  );

  expect(
    requests.map(({ body }) =>
      body === null ? "account" : (body as { issueIdsOrKeys: string[] }).issueIdsOrKeys.length,
    ),
  ).toEqual(["account", 100, 1]);
  expect(reading.status === "found" && reading.issueObservations).toHaveLength(101);
});

test("no issue asks the site nothing", async () => {
  let requestCount = 0;

  const reading = await readIssueObservations(CREDENTIALS, [], async () => {
    requestCount += 1;
    return Response.json({ issues: [] });
  });

  expect(reading).toEqual({ status: "found", issueObservations: [] });
  expect(requestCount).toBe(0);
});

test.each([401, 403])("credentials the site answers with a %i are refused", async (status) => {
  const answerWithStatus: typeof fetch = async () => new Response(null, { status });

  expect(await readIssueObservations(CREDENTIALS, ["ACME-12"], answerWithStatus)).toEqual({
    status: "refused",
  });
});

test("a site that cannot be reached is unreachable", async () => {
  const failToReach: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readIssueObservations(CREDENTIALS, ["ACME-12"], failToReach)).toEqual({
    status: "unreachable",
  });
});

test("an answer the site gives with another status fails", async () => {
  const answerWithServerError: typeof fetch = async () => new Response(null, { status: 500 });

  await expect(
    readIssueObservations(CREDENTIALS, ["ACME-12"], answerWithServerError),
  ).rejects.toThrow("with status 500");
});
