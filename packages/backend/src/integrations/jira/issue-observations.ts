import { z } from "zod";
import { sliceInGroups } from "../item-groups.ts";
import { ISSUE_COUNT_PER_REQUEST, type IssueStatus, statusAnswerSchema } from "./issues.ts";
import { type JiraCredentials, type JiraReading, requestJira } from "./requests.ts";

type IssueReadingFailure = { status: "refused" | "unreachable" };

// Jira gives no author to a comment written without an account.
const commentAnswerSchema = z.object({
  author: z.object({ accountId: z.string(), accountType: z.string() }).optional(),
  created: z.string(),
});

// An issue that the credentials are not allowed to see is left out of the answer, and Jira gives
// the latest 20 comments of each issue to a request that asks for several issues.
const issueObservationsAnswerSchema = z.object({
  issues: z.array(
    z.object({
      key: z.string(),
      fields: z.object({
        status: statusAnswerSchema,
        comment: z.object({ comments: z.array(commentAnswerSchema) }),
      }),
    }),
  ),
});

const accountAnswerSchema = z.object({ accountId: z.string() });

type CommentAnswer = z.infer<typeof commentAnswerSchema>;

// An application such as Automation for Jira comments with an account of its own, a bot whose
// comments are not the ones the user waits for.
function isBot({ author }: CommentAnswer): boolean {
  return author?.accountType === "app";
}

// A comment of the account of the credentials answers every comment written before it.
function latestUnansweredCommentAtOf(comments: CommentAnswer[], accountId: string): string | null {
  const latestComment = comments
    .filter((comment) => !isBot(comment))
    .toSorted(
      (comment, otherComment) => Date.parse(comment.created) - Date.parse(otherComment.created),
    )
    .at(-1);
  if (latestComment === undefined || latestComment.author?.accountId === accountId) {
    return null;
  }
  return new Date(latestComment.created).toISOString();
}

async function readAccountId(
  credentials: JiraCredentials,
  fetchFromJira: typeof fetch,
): Promise<JiraReading<{ accountId: string }>> {
  return requestJira(
    credentials,
    {
      method: "GET",
      path: "/rest/api/3/myself",
      description: "the reading of the account",
      answerSchema: accountAnswerSchema,
    },
    fetchFromJira,
  );
}

type JiraIssueObservation = {
  key: string;
  status: IssueStatus;
  latestUnansweredCommentAt: string | null;
};

export type JiraIssueObservationsReading =
  | { status: "found"; issueObservations: JiraIssueObservation[] }
  | IssueReadingFailure;

// Jira limits the requests of an API token and not the fields they ask for, and its comments are
// light once compressed: the comments of every issue are read again with its status.
export async function readIssueObservations(
  credentials: JiraCredentials,
  keys: string[],
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraIssueObservationsReading> {
  if (keys.length === 0) {
    return { status: "found", issueObservations: [] };
  }
  const accountReading = await readAccountId(credentials, fetchFromJira);
  if (accountReading.status !== "found") {
    return accountReading;
  }

  const issueObservations: JiraIssueObservation[] = [];
  for (const requestedKeys of sliceInGroups(keys, ISSUE_COUNT_PER_REQUEST)) {
    const issuesReading = await requestJira(
      credentials,
      {
        method: "POST",
        path: "/rest/api/3/issue/bulkfetch",
        body: { issueIdsOrKeys: requestedKeys, fields: ["status", "comment"] },
        description: `the reading of ${requestedKeys.length} issues`,
        answerSchema: issueObservationsAnswerSchema,
      },
      fetchFromJira,
    );
    if (issuesReading.status !== "found") {
      return issuesReading;
    }

    for (const { key, fields } of issuesReading.answer.issues) {
      issueObservations.push({
        key,
        status: { name: fields.status.name, category: fields.status.statusCategory.key },
        latestUnansweredCommentAt: latestUnansweredCommentAtOf(
          fields.comment.comments,
          accountReading.answer.accountId,
        ),
      });
    }
  }
  return { status: "found", issueObservations };
}
