import { expect, test } from "vitest";
import { readReviewRequestedPullRequests } from "../../../src/integrations/github/review-requested-pull-requests.ts";
import type { GhTokenReading } from "../../../src/integrations/github/token.ts";

const EXPORT_PULL_REQUEST = { url: "https://github.com/acme/web/pull/12", title: "Add the export" };
const LOGIN_PULL_REQUEST = { url: "https://github.com/acme/api/pull/87", title: "Fix the login" };
const LAST_PAGE_INFO = { hasNextPage: false, endCursor: null };

async function readFoundToken(): Promise<GhTokenReading> {
  return { status: "found", token: "gho_token" };
}

function answerWithSearch(nodes: unknown[], pageInfo: unknown = LAST_PAGE_INFO): Response {
  return Response.json({ data: { search: { nodes, pageInfo } } });
}

function requestBodyOf(init: RequestInit | undefined): {
  query: string;
  variables: { search: string; after: string | null };
} {
  return JSON.parse(String(init?.body));
}

test("readReviewRequestedPullRequests searches the open pull requests whose review is asked of the account itself", async () => {
  const requestBodies: ReturnType<typeof requestBodyOf>[] = [];

  const reading = await readReviewRequestedPullRequests(readFoundToken, async (input, init) => {
    expect(input).toBe("https://api.github.com/graphql");
    requestBodies.push(requestBodyOf(init));
    return answerWithSearch([EXPORT_PULL_REQUEST]);
  });

  expect(reading).toEqual({ status: "found", pullRequests: [EXPORT_PULL_REQUEST] });
  expect(requestBodies).toHaveLength(1);
  expect(requestBodies[0]?.variables).toEqual({
    search: "is:pr is:open archived:false user-review-requested:@me sort:created-asc",
    after: null,
  });
});

test("readReviewRequestedPullRequests reads every page of the search", async () => {
  const cursors: (string | null)[] = [];

  const reading = await readReviewRequestedPullRequests(readFoundToken, async (_input, init) => {
    const { after } = requestBodyOf(init).variables;
    cursors.push(after);
    return after === null
      ? answerWithSearch([EXPORT_PULL_REQUEST], { hasNextPage: true, endCursor: "cursor-1" })
      : answerWithSearch([LOGIN_PULL_REQUEST]);
  });

  expect(reading).toEqual({
    status: "found",
    pullRequests: [EXPORT_PULL_REQUEST, LOGIN_PULL_REQUEST],
  });
  expect(cursors).toEqual([null, "cursor-1"]);
});

test("a pull request the token is not allowed to see is left out", async () => {
  const reading = await readReviewRequestedPullRequests(readFoundToken, async () =>
    answerWithSearch([null, LOGIN_PULL_REQUEST]),
  );

  expect(reading).toEqual({ status: "found", pullRequests: [LOGIN_PULL_REQUEST] });
});

test("a token gh cannot give asks GitHub nothing", async () => {
  let requestCount = 0;

  const reading = await readReviewRequestedPullRequests(
    async () => ({ status: "cliMissing" }),
    async () => {
      requestCount += 1;
      return answerWithSearch([]);
    },
  );

  expect(reading).toEqual({ status: "cliMissing" });
  expect(requestCount).toBe(0);
});

test("a token GitHub refuses is refused when searching the pull requests to review", async () => {
  const reading = await readReviewRequestedPullRequests(
    readFoundToken,
    async () => new Response(null, { status: 401 }),
  );

  expect(reading).toEqual({ status: "refused" });
});

test("GitHub out of reach is unreachable when searching the pull requests to review", async () => {
  const reading = await readReviewRequestedPullRequests(readFoundToken, async () => {
    throw new TypeError("fetch failed");
  });

  expect(reading).toEqual({ status: "unreachable" });
});

test("a search GitHub answers with another status fails", async () => {
  await expect(
    readReviewRequestedPullRequests(
      readFoundToken,
      async () => new Response(null, { status: 502 }),
    ),
  ).rejects.toThrow("with status 502");
});
