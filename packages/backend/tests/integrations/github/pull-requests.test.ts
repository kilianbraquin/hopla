import { expect, test } from "vitest";
import {
  readPullRequest,
  type GithubPullRequestReference,
} from "../../../src/integrations/github/pull-requests.ts";
import type { GhTokenReading } from "../../../src/integrations/github/token.ts";

const REFERENCE: GithubPullRequestReference = { owner: "acme", repository: "web", number: 2104 };

const PULL_REQUEST_ANSWER = {
  title: "Add magic link sign-in",
  state: "OPEN",
  isDraft: false,
  reviewDecision: null,
  author: { login: "ada", avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4" },
  headRefName: "add-magic-link",
  baseRefName: "main",
  additions: 120,
  deletions: 34,
  updatedAt: "2026-12-04T09:30:00Z",
};

async function readFoundToken(): Promise<GhTokenReading> {
  return { status: "found", token: "gho_token" };
}

function answerWithPullRequest(pullRequest: Record<string, unknown> | null): typeof fetch {
  return async () => Response.json({ data: { repository: { pullRequest } } });
}

function answerWithStatus(status: number): typeof fetch {
  return async () => new Response(null, { status });
}

test("readPullRequest asks GitHub for the state and the review decision of the pull request", async () => {
  const requests: Request[] = [];

  await readPullRequest(REFERENCE, readFoundToken, async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json({ data: { repository: { pullRequest: PULL_REQUEST_ANSWER } } });
  });

  expect(requests).toHaveLength(1);
  expect(requests[0]?.method).toBe("POST");
  expect(requests[0]?.url).toBe("https://api.github.com/graphql");
  expect(requests[0]?.headers.get("authorization")).toBe("Bearer gho_token");
  const body: unknown = await requests[0]?.json();
  expect(body).toEqual({
    query: expect.stringMatching(/pullRequest\(number: \$number\)[^}]*reviewDecision/),
    variables: { owner: "acme", repository: "web", number: 2104 },
  });
});

test.each([
  [{ state: "MERGED", isDraft: false, reviewDecision: "APPROVED" }, "merged"],
  [{ state: "CLOSED", isDraft: false, reviewDecision: "REVIEW_REQUIRED" }, "closed"],
  [{ state: "CLOSED", isDraft: true, reviewDecision: null }, "closed"],
  [{ state: "OPEN", isDraft: true, reviewDecision: "REVIEW_REQUIRED" }, "draft"],
  [{ state: "OPEN", isDraft: false, reviewDecision: "APPROVED" }, "approved"],
  [{ state: "OPEN", isDraft: false, reviewDecision: "CHANGES_REQUESTED" }, "changesRequested"],
  [{ state: "OPEN", isDraft: false, reviewDecision: "REVIEW_REQUIRED" }, "reviewNeeded"],
  [{ state: "OPEN", isDraft: false, reviewDecision: null }, "reviewNeeded"],
] as const)("a pull request answered as %o is %s", async (pullRequestState, status) => {
  const reading = await readPullRequest(
    REFERENCE,
    readFoundToken,
    answerWithPullRequest({ ...PULL_REQUEST_ANSWER, ...pullRequestState }),
  );

  expect(reading).toMatchObject({ status: "found", pullRequest: { status } });
});

test("readPullRequest returns the title, the author, the branches and the changed lines of the pull request", async () => {
  const reading = await readPullRequest(
    REFERENCE,
    readFoundToken,
    answerWithPullRequest(PULL_REQUEST_ANSWER),
  );

  expect(reading).toEqual({
    status: "found",
    pullRequest: {
      title: "Add magic link sign-in",
      status: "reviewNeeded",
      author: { login: "ada", avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4" },
      headBranch: "add-magic-link",
      baseBranch: "main",
      additions: 120,
      deletions: 34,
      updatedAt: "2026-12-04T09:30:00.000Z",
    },
  });
});

test("a pull request whose author was deleted has no author", async () => {
  const reading = await readPullRequest(
    REFERENCE,
    readFoundToken,
    answerWithPullRequest({ ...PULL_REQUEST_ANSWER, author: null }),
  );

  expect(reading).toMatchObject({ status: "found", pullRequest: { author: null } });
});

test("a pull request that its repository does not hold is not found", async () => {
  expect(await readPullRequest(REFERENCE, readFoundToken, answerWithPullRequest(null))).toEqual({
    status: "notFound",
  });
});

test("a repository that GitHub does not show to the token is not found", async () => {
  const reading = await readPullRequest(REFERENCE, readFoundToken, async () =>
    Response.json({
      data: { repository: null },
      errors: [{ type: "NOT_FOUND", path: ["repository"], message: "Could not resolve" }],
    }),
  );

  expect(reading).toEqual({ status: "notFound" });
});

test.each(["cliMissing", "signedOut"] as const)(
  "readPullRequest asks GitHub nothing when gh is %s",
  async (status) => {
    const reading = await readPullRequest(
      REFERENCE,
      async () => ({ status }),
      async () => {
        throw new Error("GitHub was asked");
      },
    );

    expect(reading).toEqual({ status });
  },
);

test("a token that GitHub does not accept is refused", async () => {
  expect(await readPullRequest(REFERENCE, readFoundToken, answerWithStatus(401))).toEqual({
    status: "refused",
  });
});

test("a GitHub that cannot be reached is unreachable", async () => {
  const reading = await readPullRequest(REFERENCE, readFoundToken, async () => {
    throw new TypeError("fetch failed");
  });

  expect(reading).toEqual({ status: "unreachable" });
});

test("an answer that says nothing about the pull request fails", async () => {
  await expect(readPullRequest(REFERENCE, readFoundToken, answerWithStatus(500))).rejects.toThrow(
    "GitHub answered the reading of pull request acme/web#2104 with status 500",
  );
});

test("an answer without data fails", async () => {
  await expect(
    readPullRequest(REFERENCE, readFoundToken, async () =>
      Response.json({ data: null, errors: [{ type: "RATE_LIMITED", message: "Slow down" }] }),
    ),
  ).rejects.toThrow();
});
