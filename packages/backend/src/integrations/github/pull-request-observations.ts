import { z } from "zod";
import { sliceInGroups } from "../item-groups.ts";
import {
  type GithubPullRequestReference,
  type GithubPullRequestStatus,
  pullRequestStatusAnswerSchema,
  statusOf,
} from "./pull-requests.ts";
import { requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

const UNAUTHORIZED = 401;

// A query that asks for too many pull requests is refused for what it costs.
const PULL_REQUEST_COUNT_PER_REQUEST = 50;

function pullRequestAlias(index: number): string {
  return `pullRequest${index}`;
}

// Reviews come in the order they were started, and a review can be submitted after one started
// later: the latest comment is the most recent of several.
const COMMENT_COUNT_PER_PULL_REQUEST = 20;

// One field per pull request, each under its own alias and with its own variables.
function pullRequestObservationsQuery(pullRequestCount: number): string {
  const indexes = Array.from({ length: pullRequestCount }, (_, index) => index);
  const variables = indexes
    .map((index) => `$owner${index}: String!, $repository${index}: String!, $number${index}: Int!`)
    .join(", ");
  const fields = indexes
    .map(
      (index) => `
        ${pullRequestAlias(index)}: repository(owner: $owner${index}, name: $repository${index}) {
          pullRequest(number: $number${index}) {
            state
            isDraft
            reviewDecision
            comments(last: ${COMMENT_COUNT_PER_PULL_REQUEST}) {
              nodes { author { __typename login } createdAt }
            }
            reviews(last: ${COMMENT_COUNT_PER_PULL_REQUEST}) {
              nodes { author { __typename login } state submittedAt }
            }
            commits(last: 1) {
              nodes { commit { statusCheckRollup { state } } }
            }
          }
        }`,
    )
    .join("");
  return `query (${variables}) {\n        viewer { login }${fields}\n}`;
}

// GitHub gives no author to a comment whose account was deleted.
const commentAuthorAnswerSchema = z
  .object({ __typename: z.string(), login: z.string() })
  .nullable();

type CommentAuthorAnswer = z.infer<typeof commentAuthorAnswerSchema>;

const reviewAnswerSchema = z.object({
  author: commentAuthorAnswerSchema,
  state: z.enum(["PENDING", "COMMENTED", "APPROVED", "CHANGES_REQUESTED", "DISMISSED"]),
  // A pending review is not submitted yet.
  submittedAt: z.string().nullable(),
});

const pullRequestObservationAnswerSchema = pullRequestStatusAnswerSchema.extend({
  comments: z.object({
    nodes: z.array(z.object({ author: commentAuthorAnswerSchema, createdAt: z.string() })),
  }),
  // GitHub types the reviews of a pull request as optional.
  reviews: z.object({ nodes: z.array(reviewAnswerSchema) }).nullable(),
  // The rollup of a commit without any check is null.
  commits: z.object({
    nodes: z.array(
      z.object({
        commit: z.object({
          statusCheckRollup: z
            .object({ state: z.enum(["EXPECTED", "ERROR", "FAILURE", "PENDING", "SUCCESS"]) })
            .nullable(),
        }),
      }),
    ),
  }),
});

type PullRequestObservationAnswer = z.infer<typeof pullRequestObservationAnswerSchema>;

// GitHub answers the pull requests it finds next to the errors of the ones the token is not
// allowed to see, each of these with a null in its place.
const pullRequestObservationsAnswerSchema = z.object({
  data: z
    .object({ viewer: z.object({ login: z.string() }) })
    .catchall(z.object({ pullRequest: pullRequestObservationAnswerSchema.nullable() }).nullable()),
});

type GithubChecksState = "passing" | "pending" | "failing";

type GithubPullRequestObservation = {
  status: GithubPullRequestStatus;
  latestUnansweredCommentAt: string | null;
  checksState: GithubChecksState | null;
};

// GitHub refuses a review that comments or requests changes without a comment, and an approval
// tells nothing its status does not, unless the account of the token gave it: any review of its
// own answers the comments before it.
function isCommentingOrViewerReview(
  { author, state }: z.infer<typeof reviewAnswerSchema>,
  viewerLogin: string,
): boolean {
  return state === "COMMENTED" || state === "CHANGES_REQUESTED" || author?.login === viewerLogin;
}

// An application such as Copilot or Dependabot comments as a bot, whose comments are not the ones
// the user waits for.
function isBot(author: CommentAuthorAnswer): boolean {
  return author?.__typename === "Bot";
}

// A comment or a review of the account of the token answers every comment written before it.
function latestUnansweredCommentAtOf(
  { comments, reviews }: PullRequestObservationAnswer,
  viewerLogin: string,
): string | null {
  const latestComment = [
    ...comments.nodes.map(({ author, createdAt }) => ({ author, writtenAt: createdAt })),
    ...(reviews?.nodes ?? []).flatMap((review) =>
      review.submittedAt !== null && isCommentingOrViewerReview(review, viewerLogin)
        ? [{ author: review.author, writtenAt: review.submittedAt }]
        : [],
    ),
  ]
    .filter(({ author }) => !isBot(author))
    .toSorted(
      (comment, otherComment) => Date.parse(comment.writtenAt) - Date.parse(otherComment.writtenAt),
    )
    .at(-1);
  if (latestComment === undefined || latestComment.author?.login === viewerLogin) {
    return null;
  }
  return new Date(latestComment.writtenAt).toISOString();
}

const CHECKS_STATES = {
  SUCCESS: "passing",
  PENDING: "pending",
  // A required check that has not reported yet.
  EXPECTED: "pending",
  FAILURE: "failing",
  ERROR: "failing",
} as const satisfies Record<string, GithubChecksState>;

// The checks of a merged or a closed pull request block nothing.
function checksStateOf({ state, commits }: PullRequestObservationAnswer): GithubChecksState | null {
  const rollup = commits.nodes.at(-1)?.commit.statusCheckRollup ?? null;
  return state !== "OPEN" || rollup === null ? null : CHECKS_STATES[rollup.state];
}

export type GithubPullRequestObservationsReading =
  // The observations follow the references, with a null for a pull request the token cannot see.
  | { status: "found"; pullRequestObservations: (GithubPullRequestObservation | null)[] }
  | { status: "cliMissing" | "signedOut" | "refused" | "unreachable" };

export async function readPullRequestObservations(
  references: GithubPullRequestReference[],
  readToken: typeof readGhToken = readGhToken,
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubPullRequestObservationsReading> {
  const tokenReading = await readToken();
  if (tokenReading.status !== "found") {
    return { status: tokenReading.status };
  }

  const pullRequestObservations: (GithubPullRequestObservation | null)[] = [];
  for (const requestedReferences of sliceInGroups(references, PULL_REQUEST_COUNT_PER_REQUEST)) {
    const variables = Object.fromEntries(
      requestedReferences.flatMap(({ owner, repository, number }, index) => [
        [`owner${index}`, owner],
        [`repository${index}`, repository],
        [`number${index}`, number],
      ]),
    );
    const response = await requestGithub(
      tokenReading.token,
      "/graphql",
      {
        method: "POST",
        body: { query: pullRequestObservationsQuery(requestedReferences.length), variables },
      },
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
        `GitHub answered the reading of ${requestedReferences.length} pull requests with status ${response.status}`,
      );
    }

    const { data } = pullRequestObservationsAnswerSchema.parse(await response.json());
    for (const index of requestedReferences.keys()) {
      const pullRequestAnswer = data[pullRequestAlias(index)]?.pullRequest ?? null;
      pullRequestObservations.push(
        pullRequestAnswer === null
          ? null
          : {
              status: statusOf(pullRequestAnswer),
              latestUnansweredCommentAt: latestUnansweredCommentAtOf(
                pullRequestAnswer,
                data.viewer.login,
              ),
              checksState: checksStateOf(pullRequestAnswer),
            },
      );
    }
  }
  return { status: "found", pullRequestObservations };
}
