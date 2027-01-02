import { expect, test } from "vitest";
import { readPullRequestActivities } from "../../../src/integrations/github/pull-request-activity.ts";

const TOKEN = "gho_token";
const FOLLOWED_SINCE = new Date("2027-01-04T09:00:00Z");
const BEFORE_WAIT = "2027-01-04T08:00:00Z";
const DURING_WAIT = "2027-01-04T10:00:00Z";
const LATER_DURING_WAIT = "2027-01-04T11:00:00Z";

const ADA = { __typename: "User", login: "ada", name: "Ada Lovelace" };
const VIEWER = { __typename: "User", login: "grace", name: "Grace Hopper" };
const RENOVATE = { __typename: "Bot", login: "renovate" };

const ADA_EVENT_AUTHOR = { name: "Ada Lovelace", isBot: false };

type Signature = {
  name: string | null;
  email: string | null;
  user: { login: string; name: string | null } | null;
};

const ADA_SIGNATURE: Signature = {
  name: "Ada",
  email: "ada@acme.test",
  user: { login: "ada", name: "Ada Lovelace" },
};
const VIEWER_SIGNATURE: Signature = {
  name: "Grace",
  email: "grace@acme.test",
  user: { login: "grace", name: "Grace Hopper" },
};
const GITHUB_SIGNATURE: Signature = { name: "GitHub", email: "noreply@github.com", user: null };
const UNKNOWN_SIGNATURE: Signature = { name: "Ada", email: "ada@home.test", user: null };

function createFollowedPullRequest(number = 12, lastReadPosition: string | null = null) {
  return {
    linkId: number,
    reference: { owner: "acme", repository: "web", number },
    followedSince: FOLLOWED_SINCE,
    lastReadPosition,
  };
}

function createCommit(
  oid: string,
  committedDate: string,
  author = ADA_SIGNATURE,
  committer = author,
) {
  return { commit: { oid, committedDate, author, committer } };
}

function createPullRequestAnswer({
  timelineItems = [],
  commits = [],
  checks = [],
  ...fields
}: {
  timelineItems?: unknown[];
  commits?: unknown[];
  checks?: unknown[];
  viewerDidAuthor?: boolean;
  mergedAt?: string;
}) {
  return {
    viewerDidAuthor: true,
    mergedAt: null,
    headRefOid: "head",
    commits: { nodes: commits },
    statusCheckRollup: checks.length === 0 ? null : { contexts: { nodes: checks } },
    timelineItems: { nodes: timelineItems },
    ...fields,
  };
}

function answerWithPullRequests(pullRequests: unknown[]): Response {
  const repositories = pullRequests.map((pullRequest, index) => [
    `pullRequest${index}`,
    { pullRequest },
  ]);
  return Response.json({
    data: { viewer: { login: VIEWER.login }, ...Object.fromEntries(repositories) },
  });
}

async function readActivity(
  answer: Parameters<typeof createPullRequestAnswer>[0],
  lastReadPosition: string | null = null,
) {
  const reading = await readPullRequestActivities(
    TOKEN,
    [createFollowedPullRequest(12, lastReadPosition)],
    async () => answerWithPullRequests([createPullRequestAnswer(answer)]),
  );
  const activity = reading.status === "found" ? reading.linkReadings[0] : undefined;
  if (activity === undefined) {
    throw new Error("The activity of the pull request was not read");
  }
  return activity;
}

test("the comments and the reviews of a pull request tell who gave them and when they were sent", async () => {
  const review = { __typename: "PullRequestReview", submittedAt: DURING_WAIT, author: ADA };

  const { events } = await readActivity({
    timelineItems: [
      { __typename: "IssueComment", id: "comment", createdAt: DURING_WAIT, author: ADA },
      { ...review, id: "commenting", state: "COMMENTED" },
      { ...review, id: "approval", state: "APPROVED" },
      { ...review, id: "refusal", state: "CHANGES_REQUESTED" },
      { ...review, id: "dismissed", state: "DISMISSED" },
      { ...review, id: "pending", state: "PENDING", submittedAt: null },
    ],
  });

  const told = { author: ADA_EVENT_AUTHOR, occurredAt: new Date(DURING_WAIT) };
  expect(events).toEqual([
    { ...told, externalId: "comment", event: { kind: "comment" } },
    { ...told, externalId: "commenting", event: { kind: "comment" } },
    { ...told, externalId: "approval", event: { kind: "review", decision: "approved" } },
    { ...told, externalId: "refusal", event: { kind: "review", decision: "changesRequested" } },
  ]);
});

test("an author is named by its login without a name, told as a bot when it is one, and missing once deleted", async () => {
  const comment = { __typename: "IssueComment", createdAt: DURING_WAIT };

  const { events } = await readActivity({
    timelineItems: [
      { ...comment, id: "1", author: { ...ADA, name: null } },
      { ...comment, id: "2", author: { ...ADA, name: "" } },
      { ...comment, id: "3", author: RENOVATE },
      { ...comment, id: "4", author: null },
    ],
  });

  expect(events.map(({ author }) => author)).toEqual([
    { name: "ada", isBot: false },
    { name: "ada", isBot: false },
    { name: "renovate", isBot: true },
    null,
  ]);
});

test("what the token is not allowed to see is left out, and the rest is told", async () => {
  const { events } = await readActivity({
    timelineItems: [
      null,
      { __typename: "IssueComment", id: "1", createdAt: DURING_WAIT, author: ADA },
    ],
    commits: [null, createCommit("c1", DURING_WAIT)],
    checks: [null],
  });

  expect(events.map(({ event }) => event.kind)).toEqual(["comment", "commits"]);
});

test("what the user of the token does is never told", async () => {
  const { events } = await readActivity({
    mergedAt: DURING_WAIT,
    timelineItems: [
      { __typename: "IssueComment", id: "1", createdAt: DURING_WAIT, author: VIEWER },
      {
        __typename: "PullRequestReview",
        id: "2",
        state: "APPROVED",
        submittedAt: DURING_WAIT,
        author: VIEWER,
      },
      { __typename: "MergedEvent", id: "3", createdAt: DURING_WAIT, author: VIEWER },
    ],
    commits: [
      createCommit("c1", DURING_WAIT, VIEWER_SIGNATURE),
      createCommit("c2", DURING_WAIT, VIEWER_SIGNATURE, GITHUB_SIGNATURE),
      createCommit("c3", DURING_WAIT, ADA_SIGNATURE, VIEWER_SIGNATURE),
    ],
  });

  expect(events).toEqual([]);
});

test("a merge is told once, without the closing that comes with it", async () => {
  const { events } = await readActivity({
    mergedAt: DURING_WAIT,
    timelineItems: [
      { __typename: "ClosedEvent", id: "1", createdAt: "2027-01-04T09:30:00Z", author: ADA },
      { __typename: "MergedEvent", id: "2", createdAt: DURING_WAIT, author: ADA },
      { __typename: "ClosedEvent", id: "3", createdAt: "2027-01-04T10:00:01Z", author: ADA },
    ],
  });

  expect(events.map(({ externalId, event }) => [externalId, event])).toEqual([
    ["1", { kind: "statusChange", newStatus: "closed" }],
    ["2", { kind: "statusChange", newStatus: "merged" }],
  ]);
});

test("the first reading tells the commits made since the link is followed, one event for each account", async () => {
  const { events, lastReadPosition } = await readActivity({
    commits: [
      createCommit("c1", BEFORE_WAIT),
      createCommit("c2", DURING_WAIT),
      createCommit("c3", LATER_DURING_WAIT),
      createCommit("c4", DURING_WAIT, { name: "renovate[bot]", email: null, user: null }),
    ],
  });

  expect(lastReadPosition).toBe("c4");
  expect(events).toEqual([
    {
      externalId: "commits:c3",
      event: { kind: "commits" },
      author: ADA_EVENT_AUTHOR,
      occurredAt: new Date(LATER_DURING_WAIT),
    },
    {
      externalId: "commits:c4",
      event: { kind: "commits" },
      author: { name: "renovate", isBot: true },
      occurredAt: new Date(DURING_WAIT),
    },
  ]);
});

test("the commits after the last reading are told, even one made before the link was followed", async () => {
  const { events, lastReadPosition } = await readActivity(
    {
      commits: [
        createCommit("c1", DURING_WAIT, { ...ADA_SIGNATURE, user: { login: "alan", name: null } }),
        createCommit("c2", BEFORE_WAIT),
      ],
    },
    "c1",
  );

  expect(lastReadPosition).toBe("c2");
  expect(events).toMatchObject([
    { externalId: "commits:c2", author: ADA_EVENT_AUTHOR, occurredAt: FOLLOWED_SINCE },
  ]);
});

test("once a forced push has removed the last commit read, the rewritten commits alone are told, by who rewrote them", async () => {
  const { events } = await readActivity(
    {
      commits: [
        createCommit("c1", BEFORE_WAIT),
        createCommit("c2-rebased", DURING_WAIT, VIEWER_SIGNATURE, ADA_SIGNATURE),
      ],
    },
    "c2",
  );

  expect(events).toMatchObject([{ externalId: "commits:c2-rebased", author: ADA_EVENT_AUTHOR }]);
});

test.each<[string, Signature, Signature, unknown]>([
  ["GitHub commits for its author", ADA_SIGNATURE, GITHUB_SIGNATURE, ADA_EVENT_AUTHOR],
  ["has no known account", UNKNOWN_SIGNATURE, UNKNOWN_SIGNATURE, undefined],
  [
    "a bot made with the login of a user",
    {
      name: "copilot-swe-agent[bot]",
      email: null,
      user: { login: "Copilot", name: null },
    },
    GITHUB_SIGNATURE,
    { name: "copilot-swe-agent", isBot: true },
  ],
  [
    "a bot made with the name of a person",
    {
      name: "Devin AI",
      email: null,
      user: { login: "devin-ai-integration[bot]", name: null },
    },
    GITHUB_SIGNATURE,
    { name: "devin-ai-integration", isBot: true },
  ],
])(
  "a commit that %s is told by who made it, when known",
  async (_case, author, committer, told) => {
    const { events } = await readActivity({
      commits: [createCommit("c1", DURING_WAIT, author, committer)],
    });

    expect(events[0]?.author).toEqual(told);
  },
);

const FAILED_CHECKS = [
  { __typename: "CheckRun", conclusion: "SUCCESS", completedAt: DURING_WAIT },
  { __typename: "CheckRun", conclusion: null, completedAt: null },
  { __typename: "CheckRun", conclusion: "FAILURE", completedAt: BEFORE_WAIT },
  { __typename: "StatusContext", state: "ERROR", createdAt: LATER_DURING_WAIT },
  { __typename: "CheckRun", conclusion: "TIMED_OUT", completedAt: DURING_WAIT },
];

test("the checks that fail during the wait are one event, dated from the first failure", async () => {
  const { events } = await readActivity({ checks: FAILED_CHECKS });

  expect(events).toEqual([
    {
      externalId: "failedChecks:head",
      event: { kind: "failedChecks" },
      author: null,
      occurredAt: new Date(DURING_WAIT),
    },
  ]);
});

test("the failed checks are told neither for the pull request of someone else nor for a failure before the wait", async () => {
  const ofSomeoneElse = await readActivity({ checks: FAILED_CHECKS, viewerDidAuthor: false });
  const beforeWait = await readActivity({
    checks: [{ __typename: "CheckRun", conclusion: "FAILURE", completedAt: BEFORE_WAIT }],
  });

  expect(ofSomeoneElse.events).toEqual([]);
  expect(beforeWait.events).toEqual([]);
});

test("the pull requests are read in groups, each since its own date, without the ones that cannot be seen", async () => {
  const requestVariables: Record<string, unknown>[] = [];
  const followedPullRequests = Array.from({ length: 26 }, (_, index) =>
    createFollowedPullRequest(index + 1),
  );

  const reading = await readPullRequestActivities(
    TOKEN,
    followedPullRequests,
    async (input, init) => {
      expect(input).toBe("https://api.github.com/graphql");
      const { variables } = JSON.parse(String(init?.body));
      requestVariables.push(variables);
      return requestVariables.length === 1
        ? answerWithPullRequests(Array.from({ length: 25 }, () => createPullRequestAnswer({})))
        : Response.json({ data: { viewer: { login: "grace" }, pullRequest0: null } });
    },
  );

  expect(requestVariables).toHaveLength(2);
  expect(requestVariables[1]).toEqual({
    owner0: "acme",
    repository0: "web",
    number0: 26,
    since0: "2027-01-04T09:00:00.000Z",
  });
  const readLinkIds =
    reading.status === "found" ? reading.linkReadings.map(({ linkId }) => linkId) : [];
  expect(readLinkIds).toEqual(Array.from({ length: 25 }, (_, index) => index + 1));
});

test("nothing is asked of GitHub without a pull request to follow, and the failure of a request is told", async () => {
  const withoutPullRequest = await readPullRequestActivities(TOKEN, [], async () => {
    throw new Error("GitHub was asked");
  });
  const refused = await readPullRequestActivities(
    TOKEN,
    [createFollowedPullRequest()],
    async () => new Response(null, { status: 401 }),
  );

  expect(withoutPullRequest).toEqual({ status: "found", linkReadings: [] });
  expect(refused).toEqual({ status: "refused" });
});
