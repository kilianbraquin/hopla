import { expect, test } from "vitest";
import type { LinkReading } from "../../../src/actions/link-events.ts";
import { readIssueActivities } from "../../../src/integrations/jira/issue-activity.ts";
import type { JiraCredentials } from "../../../src/integrations/jira/requests.ts";

const CREDENTIALS: JiraCredentials = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
  apiToken: "secret-token",
};
const FOLLOWED_SINCE = new Date("2026-03-01T09:00:00Z");
const DURING_WAIT = "2026-03-01T10:30:00.000+0100";
const BEFORE_WAIT = "2026-03-01T09:59:59.000+0100";

const ADA = { accountId: "account-of-ada", accountType: "atlassian", displayName: "Ada Martin" };
const GRACE = { accountId: "account-of-grace", accountType: "atlassian", displayName: "Grace Roy" };
const AUTOMATION = {
  accountId: "account-of-automation",
  accountType: "app",
  displayName: "Automation for Jira",
};

type JiraAuthor = typeof ADA;
type JiraComment = { id: string; author?: JiraAuthor; created: string };
type JiraChange = {
  id: string;
  author?: JiraAuthor;
  created: string;
  items: Record<string, unknown>[];
};
type JiraIssue = { key: string; comments?: JiraComment[]; changes?: JiraChange[] };

// Answers as a site whose account is the one of Ada and that holds these issues, and keeps the
// requests it was sent.
function answerAsSite(issues: JiraIssue[], requests: Request[] = []): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    if (new URL(request.url).pathname === "/rest/api/3/myself") {
      return Response.json(ADA);
    }
    const { issueIdsOrKeys } = (await request.json()) as { issueIdsOrKeys: string[] };
    return Response.json({
      issues: issues
        .filter(({ key }) => issueIdsOrKeys.includes(key))
        .map(({ key, comments = [], changes = [] }) => ({
          key,
          fields: { comment: { comments } },
          changelog: { histories: changes },
        })),
    });
  };
}

function followIssue(key: string, linkId = 1) {
  return { linkId, followedSince: FOLLOWED_SINCE, key };
}

async function readLinkReadings(issues: JiraIssue[], keys: string[]): Promise<LinkReading[]> {
  const reading = await readIssueActivities(
    CREDENTIALS,
    keys.map((key, index) => followIssue(key, index + 1)),
    answerAsSite(issues),
  );
  if (reading.status !== "found") {
    throw new Error(`The reading is ${reading.status}`);
  }
  return reading.linkReadings;
}

async function readEvents(issue: Omit<JiraIssue, "key">) {
  const [linkReading] = await readLinkReadings([{ key: "APP-7", ...issue }], ["APP-7"]);
  return linkReading?.events;
}

test("readIssueActivities asks for the account, then for the comments and the changes of every issue in one request", async () => {
  const requests: Request[] = [];

  await readIssueActivities(
    CREDENTIALS,
    [followIssue("APP-7"), followIssue("APP-8", 2)],
    answerAsSite([], requests),
  );

  expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
    "GET https://acme.atlassian.net/rest/api/3/myself",
    "POST https://acme.atlassian.net/rest/api/3/issue/bulkfetch",
  ]);
  expect(await requests[1]?.json()).toEqual({
    issueIdsOrKeys: ["APP-7", "APP-8"],
    fields: ["comment"],
    expand: ["changelog"],
  });
});

test("a comment is an event of its author", async () => {
  expect(
    await readEvents({ comments: [{ id: "10042", author: GRACE, created: DURING_WAIT }] }),
  ).toEqual([
    {
      externalId: "comment:10042",
      event: { kind: "comment" },
      author: { name: "Grace Roy", isBot: false },
      occurredAt: new Date("2026-03-01T09:30:00Z"),
    },
  ]);
});

test("a change of the title, of the description and of the status made at once are three events", async () => {
  const events = await readEvents({
    changes: [
      {
        id: "501",
        author: GRACE,
        created: DURING_WAIT,
        items: [
          { fieldId: "summary", toString: "Export the invoices" },
          { fieldId: "description", toString: null },
          { fieldId: "status", toString: "In Review" },
        ],
      },
    ],
  });

  expect(events?.map(({ externalId, event }) => [externalId, event])).toEqual([
    ["change:501:summary", { kind: "contentChange", changedField: "title" }],
    ["change:501:description", { kind: "contentChange", changedField: "description" }],
    ["change:501:status", { kind: "statusChange", newStatus: "In Review" }],
  ]);
});

test("a change of another field is no event", async () => {
  expect(
    await readEvents({
      changes: [
        {
          id: "501",
          author: GRACE,
          created: DURING_WAIT,
          items: [{ fieldId: "assignee", toString: "Ada Martin" }, { toString: "APP-9" }, {}],
        },
      ],
    }),
  ).toEqual([]);
});

test("what the account of the credentials did is no event", async () => {
  expect(
    await readEvents({
      comments: [{ id: "10042", author: ADA, created: DURING_WAIT }],
      changes: [
        {
          id: "501",
          author: ADA,
          created: DURING_WAIT,
          items: [{ fieldId: "description", toString: "All of them" }],
        },
      ],
    }),
  ).toEqual([]);
});

test("what was done before the issue was followed is no event", async () => {
  expect(
    await readEvents({
      comments: [{ id: "10042", author: GRACE, created: BEFORE_WAIT }],
      changes: [
        {
          id: "501",
          author: GRACE,
          created: BEFORE_WAIT,
          items: [{ fieldId: "status", toString: "In Review" }],
        },
      ],
    }),
  ).toEqual([]);
});

test("an application is a bot, and what was done without an account has no author", async () => {
  const events = await readEvents({
    comments: [
      { id: "10042", author: AUTOMATION, created: DURING_WAIT },
      { id: "10043", created: DURING_WAIT },
    ],
  });

  expect(events?.map(({ author }) => author)).toEqual([
    { name: "Automation for Jira", isBot: true },
    null,
  ]);
});

test("an issue that several tasks follow is read for each of them, and one the credentials cannot see is left out", async () => {
  const comments = [{ id: "10042", author: GRACE, created: DURING_WAIT }];

  const linkReadings = await readLinkReadings(
    [{ key: "APP-7", comments }],
    ["APP-7", "APP-404", "APP-7"],
  );

  expect(linkReadings).toMatchObject([
    { linkId: 1, followedSince: FOLLOWED_SINCE, events: [{ externalId: "comment:10042" }] },
    { linkId: 3, followedSince: FOLLOWED_SINCE, events: [{ externalId: "comment:10042" }] },
  ]);
});

test("more issues than a request takes are asked for in several requests", async () => {
  const keys = Array.from({ length: 101 }, (_, index) => `APP-${index + 1}`);
  const requests: Request[] = [];

  const reading = await readIssueActivities(
    CREDENTIALS,
    keys.map((key, index) => followIssue(key, index + 1)),
    answerAsSite(
      keys.map((key) => ({ key })),
      requests,
    ),
  );

  const [, ...issueRequests] = requests;
  expect(await Promise.all(issueRequests.map((request) => request.json()))).toMatchObject([
    { issueIdsOrKeys: keys.slice(0, 100) },
    { issueIdsOrKeys: ["APP-101"] },
  ]);
  expect(reading.status === "found" && reading.linkReadings).toHaveLength(101);
});

test("no followed issue asks the site nothing", async () => {
  const failToReach: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readIssueActivities(CREDENTIALS, [], failToReach)).toEqual({
    status: "found",
    linkReadings: [],
  });
});

test("credentials that the site refuses are told as refused", async () => {
  const refuse: typeof fetch = async () => new Response(null, { status: 401 });

  expect(await readIssueActivities(CREDENTIALS, [followIssue("APP-7")], refuse)).toEqual({
    status: "refused",
  });
});

test("a site out of reach between the two requests is unreachable", async () => {
  const answerAccountAlone: typeof fetch = async (input) => {
    if (new URL(new Request(input).url).pathname === "/rest/api/3/myself") {
      return Response.json(ADA);
    }
    throw new TypeError("fetch failed");
  };

  expect(
    await readIssueActivities(CREDENTIALS, [followIssue("APP-7")], answerAccountAlone),
  ).toEqual({ status: "unreachable" });
});
