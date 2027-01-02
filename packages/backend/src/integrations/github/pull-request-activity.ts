import { z } from "zod";
import type { LinkEventReading, LinkReading } from "../../actions/link-events.ts";
import type { LinkEvent } from "../../actions/schemas.ts";
import type { GithubPullRequestReference } from "./pull-requests.ts";
import { requestGithub, visibleNodesSchema } from "./requests.ts";

// GitHub takes less than two seconds to answer this many pull requests, and twice as long for
// twice as many.
const PULL_REQUEST_COUNT_PER_REQUEST = 25;

// GitHub returns no more nodes than this to one page.
const NODE_COUNT_PER_PAGE = 100;

// The committer of what GitHub commits for an author: a merge, a suggestion, an edited file.
const GITHUB_COMMITTER_EMAIL = "noreply@github.com";

const BOT_SUFFIX = "[bot]";

const FAILED_CHECK_CONCLUSIONS = ["FAILURE", "TIMED_OUT", "STARTUP_FAILURE"];
const FAILED_COMMIT_STATUS_STATES = ["FAILURE", "ERROR"];

const PULL_REQUEST_ACTIVITY_FRAGMENTS = `
  fragment Author on Actor { __typename login ... on User { name } }
  fragment Signature on GitActor { name email user { login name } }
  fragment Activity on PullRequest {
    viewerDidAuthor
    mergedAt
    headRefOid
    commits(last: ${NODE_COUNT_PER_PAGE}) {
      nodes {
        commit { oid committedDate author { ...Signature } committer { ...Signature } }
      }
    }
    statusCheckRollup {
      contexts(first: ${NODE_COUNT_PER_PAGE}) {
        nodes {
          __typename
          ... on CheckRun { conclusion completedAt }
          ... on StatusContext { state createdAt }
        }
      }
    }
  }
`;

function pullRequestAlias(index: number): string {
  return `pullRequest${index}`;
}

// One field per pull request, each under its own alias and with its own variables.
function pullRequestActivitiesQuery(pullRequestCount: number): string {
  const indexes = Array.from({ length: pullRequestCount }, (_, index) => index);
  const variables = indexes
    .map(
      (index) =>
        `$owner${index}: String!, $repository${index}: String!, $number${index}: Int!, $since${index}: DateTime!`,
    )
    .join(", ");
  const fields = indexes
    .map(
      (index) => `
        ${pullRequestAlias(index)}: repository(owner: $owner${index}, name: $repository${index}) {
          pullRequest(number: $number${index}) {
            ...Activity
            timelineItems(
              last: ${NODE_COUNT_PER_PAGE}
              since: $since${index}
              itemTypes: [ISSUE_COMMENT, PULL_REQUEST_REVIEW, MERGED_EVENT, CLOSED_EVENT]
            ) {
              nodes {
                __typename
                ... on IssueComment { id createdAt author { ...Author } }
                ... on PullRequestReview { id state submittedAt author { ...Author } }
                ... on MergedEvent { id createdAt author: actor { ...Author } }
                ... on ClosedEvent { id createdAt author: actor { ...Author } }
              }
            }
          }
        }`,
    )
    .join("");
  return `query (${variables}) {\n  viewer { login }${fields}\n}\n${PULL_REQUEST_ACTIVITY_FRAGMENTS}`;
}

const dateSchema = z.iso.datetime().transform((date) => new Date(date));

// GitHub gives no author to what an account that was deleted did.
const authorAnswerSchema = z
  .object({ __typename: z.string(), login: z.string(), name: z.string().nullish() })
  .nullable();

const timelineItemAnswerSchema = z.discriminatedUnion("__typename", [
  z.object({
    __typename: z.literal("IssueComment"),
    id: z.string(),
    createdAt: dateSchema,
    author: authorAnswerSchema,
  }),
  z.object({
    __typename: z.literal("PullRequestReview"),
    id: z.string(),
    state: z.enum(["PENDING", "COMMENTED", "APPROVED", "CHANGES_REQUESTED", "DISMISSED"]),
    // A pending review is not submitted yet.
    submittedAt: dateSchema.nullable(),
    author: authorAnswerSchema,
  }),
  z.object({
    __typename: z.enum(["MergedEvent", "ClosedEvent"]),
    id: z.string(),
    createdAt: dateSchema,
    author: authorAnswerSchema,
  }),
]);

// The user is missing when no account of GitHub has the email address of the commit.
const signatureAnswerSchema = z
  .object({
    name: z.string().nullable(),
    email: z.string().nullable(),
    user: z.object({ login: z.string(), name: z.string().nullable() }).nullable(),
  })
  .nullable();

const commitAnswerSchema = z.object({
  oid: z.string(),
  committedDate: dateSchema,
  author: signatureAnswerSchema,
  committer: signatureAnswerSchema,
});

const checkAnswerSchema = z.discriminatedUnion("__typename", [
  z.object({
    __typename: z.literal("CheckRun"),
    conclusion: z.string().nullable(),
    completedAt: dateSchema.nullable(),
  }),
  z.object({ __typename: z.literal("StatusContext"), state: z.string(), createdAt: dateSchema }),
]);

const pullRequestActivityAnswerSchema = z.object({
  viewerDidAuthor: z.boolean(),
  mergedAt: dateSchema.nullable(),
  headRefOid: z.string(),
  commits: z.object({ nodes: visibleNodesSchema(z.object({ commit: commitAnswerSchema })) }),
  statusCheckRollup: z
    .object({ contexts: z.object({ nodes: visibleNodesSchema(checkAnswerSchema) }) })
    .nullable(),
  timelineItems: z.object({ nodes: visibleNodesSchema(timelineItemAnswerSchema) }),
});

type PullRequestActivityAnswer = z.infer<typeof pullRequestActivityAnswerSchema>;
type TimelineItemAnswer = z.infer<typeof timelineItemAnswerSchema>;
type CommitAnswer = z.infer<typeof commitAnswerSchema>;
type CheckAnswer = z.infer<typeof checkAnswerSchema>;

// GitHub answers the pull requests it finds next to the errors of the ones the token is not
// allowed to see, each of these with a null in its place.
const pullRequestActivitiesAnswerSchema = z.object({
  data: z
    .object({ viewer: z.object({ login: z.string() }) })
    .catchall(z.object({ pullRequest: pullRequestActivityAnswerSchema.nullable() }).nullable()),
});

type Author = LinkEventReading["author"];

// The author of an event with the login that tells whether it is the user of the token.
type Account = { login: string; author: NonNullable<Author> };

function botAccountOf(login: string): Account {
  const name = login.endsWith(BOT_SUFFIX) ? login.slice(0, -BOT_SUFFIX.length) : login;
  return { login, author: { name, isBot: true } };
}

function personAccountOf({ login, name }: { login: string; name?: string | null }): Account {
  const isNameMissing = name === undefined || name === null || name.trim() === "";
  return { login, author: { name: isNameMissing ? login : name, isBot: false } };
}

function accountOfAuthor(author: z.infer<typeof authorAnswerSchema>): Account | null {
  if (author === null) {
    return null;
  }
  return author.__typename === "Bot" ? botAccountOf(author.login) : personAccountOf(author);
}

// Whoever rebases a commit becomes its committer, and is the one who pushed it.
function accountOfCommit({ author, committer }: CommitAnswer): Account | null {
  const signature = committer?.email === GITHUB_COMMITTER_EMAIL ? author : committer;
  const user = signature?.user ?? null;
  // GitHub types the author of a commit as a user even for a bot, which only the suffix of its
  // login or of the name it signs with tells.
  const botLogin = [user?.login, signature?.name].find((name) => name?.endsWith(BOT_SUFFIX));
  if (typeof botLogin === "string") {
    return botAccountOf(botLogin);
  }
  return user === null ? null : personAccountOf(user);
}

const LINK_EVENT_OF_REVIEW_STATE = {
  PENDING: null,
  DISMISSED: null,
  COMMENTED: { kind: "comment" },
  APPROVED: { kind: "review", decision: "approved" },
  CHANGES_REQUESTED: { kind: "review", decision: "changesRequested" },
} as const;

function toLinkEvent(item: TimelineItemAnswer, mergedAt: Date | null): LinkEvent | null {
  switch (item.__typename) {
    case "IssueComment":
      return { kind: "comment" };
    case "PullRequestReview":
      return LINK_EVENT_OF_REVIEW_STATE[item.state];
    case "MergedEvent":
      return { kind: "statusChange", newStatus: "merged" };
    case "ClosedEvent": {
      // A merge closes the pull request too, up to a second later.
      const isClosedByMerge = mergedAt !== null && item.createdAt >= mergedAt;
      return isClosedByMerge ? null : { kind: "statusChange", newStatus: "closed" };
    }
  }
}

function timelineEventsOf(
  { timelineItems, mergedAt }: PullRequestActivityAnswer,
  viewerLogin: string,
): LinkEventReading[] {
  return timelineItems.nodes.flatMap((item) => {
    const event = toLinkEvent(item, mergedAt);
    const occurredAt = item.__typename === "PullRequestReview" ? item.submittedAt : item.createdAt;
    const account = accountOfAuthor(item.author);
    if (event === null || occurredAt === null || account?.login === viewerLogin) {
      return [];
    }
    return [{ externalId: item.id, event, author: account?.author ?? null, occurredAt }];
  });
}

// GitHub does not tell when a commit was pushed. The ones after the last commit of the last reading
// are new, whatever their date. Without it, on the first reading or once a forced push has removed
// it, only the date tells the commits made since the link is followed.
function newCommitsOf(
  commits: CommitAnswer[],
  { followedSince, lastReadPosition }: FollowedPullRequest,
): CommitAnswer[] {
  const lastReadIndex = commits.findIndex(({ oid }) => oid === lastReadPosition);
  return lastReadIndex === -1
    ? commits.filter(({ committedDate }) => committedDate > followedSince)
    : commits.slice(lastReadIndex + 1);
}

// The commits that one account pushed since the last reading are one event, dated from the last of
// them.
function commitEventsOf(
  commits: CommitAnswer[],
  followedPullRequest: FollowedPullRequest,
  viewerLogin: string,
): LinkEventReading[] {
  const eventsByLogin = new Map<string, LinkEventReading>();
  for (const commit of newCommitsOf(commits, followedPullRequest)) {
    const account = accountOfCommit(commit);
    // Nothing tells a commit without an account from one the user made with another address.
    if (account === null || account.login === viewerLogin) {
      continue;
    }
    const { followedSince } = followedPullRequest;
    eventsByLogin.set(account.login, {
      externalId: `commits:${commit.oid}`,
      event: { kind: "commits" },
      author: account.author,
      // A commit made before the link was followed was pushed after.
      occurredAt: commit.committedDate > followedSince ? commit.committedDate : followedSince,
    });
  }
  return [...eventsByLogin.values()];
}

function failureDateOf(check: CheckAnswer): Date | null {
  if (check.__typename === "StatusContext") {
    return FAILED_COMMIT_STATUS_STATES.includes(check.state) ? check.createdAt : null;
  }
  return check.conclusion !== null && FAILED_CHECK_CONCLUSIONS.includes(check.conclusion)
    ? check.completedAt
    : null;
}

// The checks of a commit that fail one after the other are one event.
function failedChecksEventsOf(
  { viewerDidAuthor, headRefOid, statusCheckRollup }: PullRequestActivityAnswer,
  followedSince: Date,
): LinkEventReading[] {
  if (!viewerDidAuthor) {
    return [];
  }
  const firstFailureDate = (statusCheckRollup?.contexts.nodes ?? [])
    .map(failureDateOf)
    .filter((failureDate) => failureDate !== null)
    .filter((failureDate) => failureDate > followedSince)
    .toSorted((date, otherDate) => date.getTime() - otherDate.getTime())
    .at(0);
  return firstFailureDate === undefined
    ? []
    : [
        {
          externalId: `failedChecks:${headRefOid}`,
          event: { kind: "failedChecks" },
          author: null,
          occurredAt: firstFailureDate,
        },
      ];
}

// The last read position is the last commit of the last reading.
type FollowedPullRequest = Pick<LinkReading, "linkId" | "followedSince" | "lastReadPosition"> & {
  reference: GithubPullRequestReference;
};

export type GithubPullRequestActivitiesReading =
  // A pull request that the token cannot see is left out.
  { status: "found"; linkReadings: LinkReading[] } | { status: "refused" | "unreachable" };

function toLinkReading(
  answer: PullRequestActivityAnswer,
  followedPullRequest: FollowedPullRequest,
  viewerLogin: string,
): LinkReading {
  const { linkId, followedSince } = followedPullRequest;
  const commits = answer.commits.nodes.map(({ commit }) => commit);
  return {
    linkId,
    followedSince,
    lastReadPosition: commits.at(-1)?.oid ?? null,
    events: [
      ...timelineEventsOf(answer, viewerLogin),
      ...commitEventsOf(commits, followedPullRequest, viewerLogin),
      ...failedChecksEventsOf(answer, followedSince),
    ],
  };
}

export async function readPullRequestActivities(
  token: string,
  followedPullRequests: FollowedPullRequest[],
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubPullRequestActivitiesReading> {
  const linkReadings: LinkReading[] = [];
  for (
    let start = 0;
    start < followedPullRequests.length;
    start += PULL_REQUEST_COUNT_PER_REQUEST
  ) {
    const requestedPullRequests = followedPullRequests.slice(
      start,
      start + PULL_REQUEST_COUNT_PER_REQUEST,
    );
    const variables = Object.fromEntries(
      requestedPullRequests.flatMap(({ reference, followedSince }, index) => [
        [`owner${index}`, reference.owner],
        [`repository${index}`, reference.repository],
        [`number${index}`, reference.number],
        [`since${index}`, followedSince.toISOString()],
      ]),
    );
    const activitiesReading = await requestGithub(
      token,
      {
        method: "POST",
        path: "/graphql",
        body: { query: pullRequestActivitiesQuery(requestedPullRequests.length), variables },
        description: `the reading of the activity of ${requestedPullRequests.length} pull requests`,
        answerSchema: pullRequestActivitiesAnswerSchema,
      },
      fetchFromGithub,
    );
    if (activitiesReading.status !== "found") {
      return activitiesReading;
    }

    const { data } = activitiesReading.answer;
    for (const [index, followedPullRequest] of requestedPullRequests.entries()) {
      const answer = data[pullRequestAlias(index)]?.pullRequest ?? null;
      if (answer !== null) {
        linkReadings.push(toLinkReading(answer, followedPullRequest, data.viewer.login));
      }
    }
  }
  return { status: "found", linkReadings };
}
