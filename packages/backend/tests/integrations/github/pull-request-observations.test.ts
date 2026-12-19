import { expect, test } from "vitest";
import { readPullRequestObservations } from "../../../src/integrations/github/pull-request-observations.ts";
import type { GithubPullRequestReference } from "../../../src/integrations/github/pull-requests.ts";
import type { GhTokenReading } from "../../../src/integrations/github/token.ts";

const WEB_PULL_REQUEST: GithubPullRequestReference = {
  owner: "acme",
  repository: "web",
  number: 2104,
};
const API_PULL_REQUEST: GithubPullRequestReference = {
  owner: "acme",
  repository: "api",
  number: 87,
};
const VIEWER = { login: "ada" };
const NO_COMMENT = { comments: { nodes: [] }, reviews: { nodes: [] } };
const NO_CHECK = { commits: { nodes: [{ commit: { statusCheckRollup: null } }] } };
const APPROVED_ANSWER = {
  state: "OPEN",
  isDraft: false,
  reviewDecision: "APPROVED",
  ...NO_COMMENT,
  ...NO_CHECK,
};
const MERGED_ANSWER = {
  state: "MERGED",
  isDraft: false,
  reviewDecision: "APPROVED",
  ...NO_COMMENT,
  ...NO_CHECK,
};

async function readFoundToken(): Promise<GhTokenReading> {
  return { status: "found", token: "gho_token" };
}

function answerWithData(data: Record<string, unknown>): typeof fetch {
  return async () => Response.json({ data: { viewer: VIEWER, ...data } });
}

function commentBy(login: string | null, createdAt: string) {
  return { author: login === null ? null : { __typename: "User", login }, createdAt };
}

function botCommentBy(login: string, createdAt: string) {
  return { author: { __typename: "Bot", login }, createdAt };
}

function reviewBy(login: string, state: string, submittedAt: string | null) {
  return { author: { __typename: "User", login }, state, submittedAt };
}

function botReviewBy(login: string, state: string, submittedAt: string) {
  return { author: { __typename: "Bot", login }, state, submittedAt };
}

async function readLatestUnansweredCommentAt(
  comments: { nodes: unknown[] },
  reviews: { nodes: unknown[] } | null,
): Promise<string | null | undefined> {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST],
    readFoundToken,
    answerWithData({ pullRequest0: { pullRequest: { ...APPROVED_ANSWER, comments, reviews } } }),
  );
  return reading.status === "found"
    ? reading.pullRequestObservations[0]?.latestUnansweredCommentAt
    : undefined;
}

test("readPullRequestObservations asks GitHub for every pull request in one request", async () => {
  const requests: Request[] = [];

  await readPullRequestObservations(
    [WEB_PULL_REQUEST, API_PULL_REQUEST],
    readFoundToken,
    async (input, init) => {
      requests.push(new Request(input, init));
      return Response.json({
        data: {
          viewer: VIEWER,
          pullRequest0: { pullRequest: APPROVED_ANSWER },
          pullRequest1: { pullRequest: MERGED_ANSWER },
        },
      });
    },
  );

  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toBe("https://api.github.com/graphql");
  expect(requests[0]?.headers.get("authorization")).toBe("Bearer gho_token");
  const body: unknown = await requests[0]?.json();
  expect(body).toEqual({
    query: expect.stringMatching(
      /pullRequest0: repository\(owner: \$owner0, name: \$repository0\)[^]*pullRequest1: repository\(owner: \$owner1, name: \$repository1\)/,
    ),
    variables: {
      owner0: "acme",
      repository0: "web",
      number0: 2104,
      owner1: "acme",
      repository1: "api",
      number1: 87,
    },
  });
});

test("the observations follow the pull requests they were asked for", async () => {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST, API_PULL_REQUEST],
    readFoundToken,
    answerWithData({
      pullRequest1: { pullRequest: MERGED_ANSWER },
      pullRequest0: { pullRequest: APPROVED_ANSWER },
    }),
  );

  expect(reading).toEqual({
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: null },
      { status: "merged", latestUnansweredCommentAt: null, checksState: null },
    ],
  });
});

test("a pull request or a repository the token cannot see has no observation", async () => {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST, API_PULL_REQUEST, { owner: "acme", repository: "web", number: 9999 }],
    readFoundToken,
    async () =>
      Response.json({
        data: {
          viewer: VIEWER,
          pullRequest0: { pullRequest: APPROVED_ANSWER },
          pullRequest1: null,
          pullRequest2: { pullRequest: null },
        },
        errors: [{ type: "NOT_FOUND", path: ["pullRequest1"] }],
      }),
  );

  expect(reading).toEqual({
    status: "found",
    pullRequestObservations: [
      { status: "approved", latestUnansweredCommentAt: null, checksState: null },
      null,
      null,
    ],
  });
});

test("more pull requests than a request takes are asked for in several requests", async () => {
  const references = Array.from({ length: 51 }, (_, index) => ({
    owner: "acme",
    repository: "web",
    number: index + 1,
  }));
  const requestedPullRequestCounts: number[] = [];

  const reading = await readPullRequestObservations(
    references,
    readFoundToken,
    async (_input, init) => {
      const { variables } = JSON.parse(String(init?.body)) as {
        variables: Record<string, unknown>;
      };
      const pullRequestCount = Object.keys(variables).length / 3;
      requestedPullRequestCounts.push(pullRequestCount);
      return Response.json({
        data: {
          viewer: VIEWER,
          ...Object.fromEntries(
            Array.from({ length: pullRequestCount }, (_, index) => [
              `pullRequest${index}`,
              { pullRequest: APPROVED_ANSWER },
            ]),
          ),
        },
      });
    },
  );

  expect(requestedPullRequestCounts).toEqual([50, 1]);
  expect(reading).toMatchObject({ status: "found" });
  expect(reading.status === "found" && reading.pullRequestObservations).toHaveLength(51);
});

test("no pull request asks GitHub nothing but tells what comes of the token", async () => {
  let requestCount = 0;
  async function countRequest(): Promise<Response> {
    requestCount += 1;
    return Response.json({ data: {} });
  }

  expect(await readPullRequestObservations([], readFoundToken, countRequest)).toEqual({
    status: "found",
    pullRequestObservations: [],
  });
  expect(
    await readPullRequestObservations([], async () => ({ status: "signedOut" }), countRequest),
  ).toEqual({ status: "signedOut" });
  expect(requestCount).toBe(0);
});

function answerWithChecks(state: string, checksState: string | null): typeof fetch {
  return answerWithData({
    pullRequest0: {
      pullRequest: {
        ...APPROVED_ANSWER,
        state,
        commits: {
          nodes: [
            {
              commit: {
                statusCheckRollup: checksState === null ? null : { state: checksState },
              },
            },
          ],
        },
      },
    },
  });
}

async function readChecksState(
  state: string,
  checksState: string | null,
): Promise<string | null | undefined> {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST],
    readFoundToken,
    answerWithChecks(state, checksState),
  );
  return reading.status === "found" ? reading.pullRequestObservations[0]?.checksState : undefined;
}

test("the checks of the last commit of an open pull request pass, run or fail", async () => {
  expect(await readChecksState("OPEN", "SUCCESS")).toBe("passing");
  expect(await readChecksState("OPEN", "PENDING")).toBe("pending");
  expect(await readChecksState("OPEN", "EXPECTED")).toBe("pending");
  expect(await readChecksState("OPEN", "FAILURE")).toBe("failing");
  expect(await readChecksState("OPEN", "ERROR")).toBe("failing");
});

test("a pull request without any check has no state of its checks", async () => {
  expect(await readChecksState("OPEN", null)).toBeNull();
});

test("the checks of a merged or a closed pull request have no state", async () => {
  expect(await readChecksState("MERGED", "FAILURE")).toBeNull();
  expect(await readChecksState("CLOSED", "FAILURE")).toBeNull();
});

test("the latest comment of someone else is unanswered", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      {
        nodes: [
          commentBy("grace", "2026-03-01T08:00:00Z"),
          commentBy("ada", "2026-03-01T08:30:00Z"),
          commentBy("grace", "2026-03-01T09:00:00Z"),
        ],
      },
      { nodes: [] },
    ),
  ).toBe("2026-03-01T09:00:00.000Z");
});

test("a comment of the account of the token answers the comments before it", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      {
        nodes: [
          commentBy("grace", "2026-03-01T08:00:00Z"),
          commentBy("ada", "2026-03-01T08:30:00Z"),
        ],
      },
      { nodes: [reviewBy("linus", "COMMENTED", "2026-03-01T08:15:00Z")] },
    ),
  ).toBeNull();
});

test("a review submitted after the comments and the reviews started later is the latest comment", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      { nodes: [commentBy("ada", "2026-03-01T08:30:00Z")] },
      {
        nodes: [
          reviewBy("grace", "CHANGES_REQUESTED", "2026-03-01T09:00:00Z"),
          reviewBy("linus", "COMMENTED", "2026-03-01T08:45:00Z"),
        ],
      },
    ),
  ).toBe("2026-03-01T09:00:00.000Z");
});

test("an approval of someone else is not a comment", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      { nodes: [commentBy("ada", "2026-03-01T08:30:00Z")] },
      { nodes: [reviewBy("grace", "APPROVED", "2026-03-01T09:00:00Z")] },
    ),
  ).toBeNull();
});

test("any review the account of the token submitted answers the comments before it", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      { nodes: [commentBy("grace", "2026-03-01T08:30:00Z")] },
      {
        nodes: [
          reviewBy("ada", "APPROVED", "2026-03-01T09:00:00Z"),
          reviewBy("ada", "PENDING", null),
        ],
      },
    ),
  ).toBeNull();
});

test("a comment or a review of a bot is left out", async () => {
  expect(
    await readLatestUnansweredCommentAt(
      {
        nodes: [
          commentBy("grace", "2026-03-01T08:00:00Z"),
          botCommentBy("vercel", "2026-03-01T08:30:00Z"),
        ],
      },
      {
        nodes: [botReviewBy("copilot-pull-request-reviewer", "COMMENTED", "2026-03-01T09:00:00Z")],
      },
    ),
  ).toBe("2026-03-01T08:00:00.000Z");
});

test("a comment whose author deleted their account is unanswered", async () => {
  expect(
    await readLatestUnansweredCommentAt({ nodes: [commentBy(null, "2026-03-01T08:00:00Z")] }, null),
  ).toBe("2026-03-01T08:00:00.000Z");
});

test("a pull request without a comment has no unanswered comment", async () => {
  expect(await readLatestUnansweredCommentAt({ nodes: [] }, null)).toBeNull();
});

test("the comments and the reviews are asked for with the account of the token", async () => {
  let query = "";

  await readPullRequestObservations([WEB_PULL_REQUEST], readFoundToken, async (_input, init) => {
    query = String((JSON.parse(String(init?.body)) as { query: unknown }).query);
    return Response.json({
      data: { viewer: VIEWER, pullRequest0: { pullRequest: APPROVED_ANSWER } },
    });
  });

  expect(query).toContain("viewer { login }");
  expect(query).toContain("author { __typename login }");
  expect(query).toContain("comments(last: 20)");
  expect(query).toContain("reviews(last: 20)");
});

test("a token GitHub refuses is refused", async () => {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST],
    readFoundToken,
    async () => new Response(null, { status: 401 }),
  );

  expect(reading).toEqual({ status: "refused" });
});

test("GitHub out of reach is unreachable", async () => {
  const reading = await readPullRequestObservations(
    [WEB_PULL_REQUEST],
    readFoundToken,
    async () => {
      throw new TypeError("fetch failed");
    },
  );

  expect(reading).toEqual({ status: "unreachable" });
});

test("an answer GitHub gives with another status fails", async () => {
  await expect(
    readPullRequestObservations(
      [WEB_PULL_REQUEST],
      readFoundToken,
      async () => new Response(null, { status: 502 }),
    ),
  ).rejects.toThrow("with status 502");
});
