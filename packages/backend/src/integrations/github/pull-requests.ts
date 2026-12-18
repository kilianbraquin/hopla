import { z } from "zod";
import { requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

const UNAUTHORIZED = 401;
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
          avatarUrl
        }
        headRefName
        baseRefName
        additions
        deletions
        updatedAt
      }
    }
  }
`;

export const pullRequestStatusAnswerSchema = z.object({
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean(),
  reviewDecision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REVIEW_REQUIRED"]).nullable(),
});

const pullRequestAnswerSchema = pullRequestStatusAnswerSchema.extend({
  title: z.string(),
  // GitHub gives no author to a pull request whose account was deleted.
  author: z.object({ login: z.string(), avatarUrl: z.url() }).nullable(),
  headRefName: z.string(),
  baseRefName: z.string(),
  additions: z.number().int(),
  deletions: z.number().int(),
  updatedAt: z.string(),
});

// GitHub answers a repository or a pull request that the token is not allowed to see as one
// that does not exist: with a null in its place.
const repositoryAnswerSchema = z.object({
  data: z.object({
    repository: z.object({ pullRequest: pullRequestAnswerSchema.nullable() }).nullable(),
  }),
});

export type GithubPullRequestStatus =
  | "draft"
  | "reviewNeeded"
  | "changesRequested"
  | "approved"
  | "merged"
  | "closed";

/** @internal */
export type GithubPullRequest = {
  title: string;
  status: GithubPullRequestStatus;
  author: { login: string; avatarUrl: string } | null;
  headBranch: string;
  baseBranch: string;
  additions: number;
  deletions: number;
  updatedAt: string;
};

export type GithubPullRequestReading =
  | { status: "found"; pullRequest: GithubPullRequest }
  | { status: "notFound" | "cliMissing" | "signedOut" | "refused" | "unreachable" };

export function statusOf({
  state,
  isDraft,
  reviewDecision,
}: z.infer<typeof pullRequestStatusAnswerSchema>): GithubPullRequestStatus {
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

export async function readPullRequest(
  reference: GithubPullRequestReference,
  readToken: typeof readGhToken = readGhToken,
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubPullRequestReading> {
  const tokenReading = await readToken();
  if (tokenReading.status !== "found") {
    return { status: tokenReading.status };
  }

  const response = await requestGithub(
    tokenReading.token,
    "/graphql",
    { method: "POST", body: { query: PULL_REQUEST_QUERY, variables: reference } },
    fetchFromGithub,
  );
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (response.status === UNAUTHORIZED) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(
      `GitHub answered the reading of pull request ${reference.owner}/${reference.repository}#${reference.number} with status ${response.status}`,
    );
  }

  const { data } = repositoryAnswerSchema.parse(await response.json());
  const pullRequestAnswer = data.repository?.pullRequest ?? null;
  if (pullRequestAnswer === null) {
    return { status: "notFound" };
  }
  return {
    status: "found",
    pullRequest: {
      title: pullRequestAnswer.title,
      status: statusOf(pullRequestAnswer),
      author: pullRequestAnswer.author,
      headBranch: pullRequestAnswer.headRefName,
      baseBranch: pullRequestAnswer.baseRefName,
      additions: pullRequestAnswer.additions,
      deletions: pullRequestAnswer.deletions,
      updatedAt: new Date(pullRequestAnswer.updatedAt).toISOString(),
    },
  };
}
