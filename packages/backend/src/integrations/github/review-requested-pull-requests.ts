import { z } from "zod";
import { type GithubAnswer, requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

// GitHub returns no more results than this to one page of a search.
const PULL_REQUEST_COUNT_PER_PAGE = 100;

// Review requests made to a team of the user are left out: a team that owns a large part of a
// repository is asked to review most of its pull requests.
const REVIEW_REQUESTED_PULL_REQUESTS_SEARCH =
  "is:pr is:open archived:false user-review-requested:@me sort:created-asc";

const REVIEW_REQUESTED_PULL_REQUESTS_QUERY = `query ($search: String!, $after: String) {
  search(query: $search, type: ISSUE, first: ${PULL_REQUEST_COUNT_PER_PAGE}, after: $after) {
    nodes { ... on PullRequest { url title } }
    pageInfo { hasNextPage endCursor }
  }
}`;

const reviewRequestedPullRequestAnswerSchema = z.object({ url: z.url(), title: z.string() });

// GitHub answers the pull requests it finds next to the errors of the ones the token is not
// allowed to see, such as those of an organization that requires single sign-on, each of these
// with a null in its place.
const reviewRequestedPullRequestsAnswerSchema = z.object({
  data: z.object({
    search: z.object({
      nodes: z.array(reviewRequestedPullRequestAnswerSchema.nullable()),
      pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
    }),
  }),
});

type ReviewRequestedPullRequest = z.infer<typeof reviewRequestedPullRequestAnswerSchema>;

type ReviewRequestedPullRequestsAnswer = z.infer<typeof reviewRequestedPullRequestsAnswerSchema>;

export type GithubReviewRequestedPullRequestsReading =
  // The pull requests come in the order they were created, the oldest first.
  | { status: "found"; pullRequests: ReviewRequestedPullRequest[] }
  | { status: "cliMissing" | "signedOut" | "refused" | "unreachable" };

async function requestSearchPage(
  token: string,
  cursor: string | null,
  fetchFromGithub: typeof fetch,
): Promise<GithubAnswer<ReviewRequestedPullRequestsAnswer>> {
  return requestGithub(
    token,
    {
      path: "/graphql",
      body: {
        query: REVIEW_REQUESTED_PULL_REQUESTS_QUERY,
        variables: { search: REVIEW_REQUESTED_PULL_REQUESTS_SEARCH, after: cursor },
      },
      description: "the search of the pull requests to review",
      answerSchema: reviewRequestedPullRequestsAnswerSchema,
    },
    fetchFromGithub,
  );
}

export async function readReviewRequestedPullRequests(
  readToken: typeof readGhToken = readGhToken,
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubReviewRequestedPullRequestsReading> {
  const tokenReading = await readToken();
  if (tokenReading.status !== "found") {
    return { status: tokenReading.status };
  }

  const pullRequests: ReviewRequestedPullRequest[] = [];
  let cursor: string | null = null;
  do {
    const searchReading = await requestSearchPage(tokenReading.token, cursor, fetchFromGithub);
    if (searchReading.status !== "answered") {
      return searchReading;
    }

    const { search } = searchReading.answer.data;
    for (const pullRequest of search.nodes) {
      if (pullRequest !== null) {
        pullRequests.push(pullRequest);
      }
    }
    cursor = search.pageInfo.hasNextPage ? search.pageInfo.endCursor : null;
  } while (cursor !== null);
  return { status: "found", pullRequests };
}
