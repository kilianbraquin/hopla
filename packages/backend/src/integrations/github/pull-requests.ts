import { z } from "zod";
import type { githubLinkChecksSchema, githubLinkStatusSchema } from "./link-observation-schemas.ts";
import { requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

const GITHUB_OWNER = /^[A-Za-z0-9-]+$/;
const GITHUB_REPOSITORY = /^[A-Za-z0-9._-]+$/;

export const githubPullRequestReferenceSchema = z.strictObject({
  owner: z.string().regex(GITHUB_OWNER),
  repository: z.string().regex(GITHUB_REPOSITORY),
  number: z.number().int().positive(),
});

export type GithubPullRequestReference = z.infer<typeof githubPullRequestReferenceSchema>;

// The REST API does not tell the review decision of a pull request, only its reviews, from
// which the decision would have to be worked out again.
const PULL_REQUEST_QUERY = `
  query ($owner: String!, $repository: String!, $number: Int!) {
    repository(owner: $owner, name: $repository) {
      pullRequest(number: $number) {
        title
        state
        isDraft
        reviewDecision
        author {
          login
        }
        additions
        deletions
        statusCheckRollup {
          state
        }
      }
    }
  }
`;

export const pullRequestStatusAndChecksAnswerSchema = z.object({
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean(),
  reviewDecision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REVIEW_REQUIRED"]).nullable(),
  // The checks of the head of a pull request, null without any check.
  statusCheckRollup: z
    .object({ state: z.enum(["EXPECTED", "ERROR", "FAILURE", "PENDING", "SUCCESS"]) })
    .nullable(),
});

const pullRequestAnswerSchema = pullRequestStatusAndChecksAnswerSchema.extend({
  title: z.string(),
  // GitHub gives no author to a pull request whose account was deleted.
  author: z.object({ login: z.string() }).nullable(),
  additions: z.number().int(),
  deletions: z.number().int(),
});

// GitHub answers a repository or a pull request that the token is not allowed to see as one
// that does not exist: with a null in its place.
const repositoryAnswerSchema = z.object({
  data: z.object({
    repository: z.object({ pullRequest: pullRequestAnswerSchema.nullable() }).nullable(),
  }),
});

export type GithubPullRequestStatus = z.infer<typeof githubLinkStatusSchema>["status"];

export type GithubChecksState = z.infer<typeof githubLinkChecksSchema>["state"];

/** @internal */
export type GithubPullRequest = {
  title: string;
  status: GithubPullRequestStatus;
  // Null for a merged or a closed pull request.
  checksState: GithubChecksState | null;
  author: { login: string } | null;
  additions: number;
  deletions: number;
};

export type GithubPullRequestReading =
  | { status: "found"; pullRequest: GithubPullRequest }
  | { status: "notFound" | "cliMissing" | "signedOut" | "refused" | "unreachable" };

export function statusOf({
  state,
  isDraft,
  reviewDecision,
}: z.infer<typeof pullRequestStatusAndChecksAnswerSchema>): GithubPullRequestStatus {
  if (state === "MERGED") {
    return "merged";
  }
  if (state === "CLOSED") {
    return "closed";
  }
  if (isDraft) {
    return "draft";
  }
  if (reviewDecision === "APPROVED") {
    return "approved";
  }
  if (reviewDecision === "CHANGES_REQUESTED") {
    return "changesRequested";
  }
  // GitHub gives no decision to a pull request that nobody reviewed in a repository that
  // requires no review: it waits for one all the same.
  return "reviewNeeded";
}

const CHECKS_STATES = {
  SUCCESS: "passing",
  PENDING: "running",
  // A required check that has not reported yet.
  EXPECTED: "running",
  FAILURE: "failing",
  ERROR: "failing",
} as const satisfies Record<string, GithubChecksState>;

// The checks of a merged or a closed pull request block nothing.
export function checksStateOf({
  state,
  statusCheckRollup,
}: z.infer<typeof pullRequestStatusAndChecksAnswerSchema>): GithubChecksState | null {
  if (state !== "OPEN") {
    return null;
  }
  return statusCheckRollup === null ? "none" : CHECKS_STATES[statusCheckRollup.state];
}

export async function readPullRequest(
  reference: GithubPullRequestReference,
  readToken: typeof readGhToken = readGhToken,
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubPullRequestReading> {
  const tokenReading = await readToken();
  if (tokenReading.status !== "found") {
    return { status: tokenReading.status };
  }

  const repositoryReading = await requestGithub(
    tokenReading.token,
    {
      method: "POST",
      path: "/graphql",
      body: { query: PULL_REQUEST_QUERY, variables: reference },
      description: `the reading of pull request ${reference.owner}/${reference.repository}#${reference.number}`,
      answerSchema: repositoryAnswerSchema,
    },
    fetchFromGithub,
  );
  if (repositoryReading.status !== "found") {
    return repositoryReading;
  }

  const pullRequestAnswer = repositoryReading.answer.data.repository?.pullRequest ?? null;
  if (pullRequestAnswer === null) {
    return { status: "notFound" };
  }
  return {
    status: "found",
    pullRequest: {
      title: pullRequestAnswer.title,
      status: statusOf(pullRequestAnswer),
      checksState: checksStateOf(pullRequestAnswer),
      author: pullRequestAnswer.author,
      additions: pullRequestAnswer.additions,
      deletions: pullRequestAnswer.deletions,
    },
  };
}
