import { z } from "zod";
import type { LinkEventReading, LinkReading } from "../../actions/link-events.ts";
import type { LinkEvent } from "../../actions/schemas.ts";
import { sliceInGroups } from "../item-groups.ts";
import { type JiraCredentials, requestJira } from "./requests.ts";

// Jira returns no more issues than this to a request that asks for their comments or their
// changelog.
const ISSUE_COUNT_PER_REQUEST = 100;

const accountAnswerSchema = z.object({ accountId: z.string() });

// Jira gives no author to what was done without an account.
const authorAnswerSchema = z
  .object({ accountId: z.string(), accountType: z.string(), displayName: z.string() })
  .nullish();

const dateSchema = z.coerce.date();

// An item that Jira gives without its new value inherits the `toString` method of every object.
const changeAnswerSchema = z.object({ fieldId: z.string().optional(), toString: z.unknown() });

const statusNameSchema = z.string();

// Jira gives the latest 20 comments and the latest 40 changes of each issue to a request that asks
// for several issues, and leaves out the issues that the credentials cannot see.
const issueActivitiesAnswerSchema = z.object({
  issues: z.array(
    z.object({
      key: z.string(),
      fields: z.object({
        comment: z.object({
          comments: z.array(
            z.object({ id: z.string(), author: authorAnswerSchema, created: dateSchema }),
          ),
        }),
      }),
      changelog: z.object({
        histories: z.array(
          z.object({
            id: z.string(),
            author: authorAnswerSchema,
            created: dateSchema,
            items: z.array(changeAnswerSchema),
          }),
        ),
      }),
    }),
  ),
});

type IssueActivityAnswer = z.infer<typeof issueActivitiesAnswerSchema>["issues"][number];

function toLinkEvent(change: z.infer<typeof changeAnswerSchema>): LinkEvent | null {
  switch (change.fieldId) {
    case "summary":
      return { kind: "contentChange", changedField: "title" };
    case "description":
      return { kind: "contentChange", changedField: "description" };
    case "status":
      return { kind: "statusChange", newStatus: statusNameSchema.parse(change.toString) };
    default:
      return null;
  }
}

// An application, such as Automation for Jira, has an account of its own.
function toEventAuthor(author: z.infer<typeof authorAnswerSchema>): LinkEventReading["author"] {
  return author === undefined || author === null
    ? null
    : { name: author.displayName, isBot: author.accountType === "app" };
}

function eventsOfOthers(
  { fields, changelog }: IssueActivityAnswer,
  followedSince: Date,
  userAccountId: string,
): LinkEventReading[] {
  const comments = fields.comment.comments.map(({ id, author, created }) => ({
    externalId: `comment:${id}`,
    event: { kind: "comment" } as const,
    author,
    occurredAt: created,
  }));
  const changes = changelog.histories.flatMap(({ id, author, created, items }) =>
    items.flatMap((change) => {
      const event = toLinkEvent(change);
      return event === null
        ? []
        : [{ externalId: `change:${id}:${change.fieldId}`, event, author, occurredAt: created }];
    }),
  );
  return [...comments, ...changes]
    .filter(
      ({ author, occurredAt }) => author?.accountId !== userAccountId && occurredAt > followedSince,
    )
    .map(({ author, ...linkEvent }) => ({ ...linkEvent, author: toEventAuthor(author) }));
}

type FollowedIssue = Pick<LinkReading, "linkId" | "followedSince"> & { key: string };

export type JiraIssueActivitiesReading =
  // An issue that the credentials cannot see is left out.
  { status: "found"; linkReadings: LinkReading[] } | { status: "refused" | "unreachable" };

export async function readIssueActivities(
  credentials: JiraCredentials,
  followedIssues: FollowedIssue[],
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraIssueActivitiesReading> {
  if (followedIssues.length === 0) {
    return { status: "found", linkReadings: [] };
  }
  const accountReading = await requestJira(
    credentials,
    {
      method: "GET",
      path: "/rest/api/3/myself",
      description: "the reading of the account",
      answerSchema: accountAnswerSchema,
    },
    fetchFromJira,
  );
  if (accountReading.status !== "found") {
    return accountReading;
  }

  const linkReadings: LinkReading[] = [];
  for (const requestedIssues of sliceInGroups(followedIssues, ISSUE_COUNT_PER_REQUEST)) {
    const activitiesReading = await requestJira(
      credentials,
      {
        method: "POST",
        path: "/rest/api/3/issue/bulkfetch",
        body: {
          issueIdsOrKeys: requestedIssues.map(({ key }) => key),
          fields: ["comment"],
          expand: ["changelog"],
        },
        description: `the reading of the activity of ${requestedIssues.length} issues`,
        answerSchema: issueActivitiesAnswerSchema,
      },
      fetchFromJira,
    );
    if (activitiesReading.status !== "found") {
      return activitiesReading;
    }

    // Jira gives an issue that several tasks follow once.
    const foundIssuesByKey = new Map(
      activitiesReading.answer.issues.map((issue) => [issue.key, issue]),
    );
    for (const { key, linkId, followedSince } of requestedIssues) {
      const issue = foundIssuesByKey.get(key);
      if (issue !== undefined) {
        linkReadings.push({
          linkId,
          followedSince,
          lastReadPosition: null,
          events: eventsOfOthers(issue, followedSince, accountReading.answer.accountId),
        });
      }
    }
  }
  return { status: "found", linkReadings };
}
