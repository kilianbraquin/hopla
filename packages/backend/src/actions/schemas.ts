import { isAbsolute } from "node:path";
import { z } from "zod";
import { EXTERNAL_ACTOR_TOOLS, PROJECT_COLORS, TASK_STATUSES } from "../database/schema.ts";

const nonEmptyText = z.string().trim().min(1);

export const actorIdSchema = z
  .string()
  .describe("Identifier of the actor making the call, returned by createActorId");
export const toolSchema = z
  .enum(EXTERNAL_ACTOR_TOOLS)
  .describe("Tool that runs the session: claude-code for Claude Code, other for any other tool");
export const sessionIdSchema = nonEmptyText.describe(
  "Identifier of the session in the tool, when the tool has one. Required for Claude Code: the UUID that the command echo $CLAUDE_CODE_SESSION_ID prints",
);
export const claudeCodeSessionIdSchema = z.uuid();
export const idSchema = z.int().positive();
export const taskTitleSchema = nonEmptyText.describe("Title of the task: the outcome it aims at");
export const taskDescriptionSchema = nonEmptyText.describe(
  "What the task must achieve, in Markdown. A task written as Hopla#22 becomes a link that opens it in the application, whereas its address opens a new tab",
);
export const projectNameSchema = nonEmptyText;
// The client cannot read this limit: `DESCRIPTION_MAX_LENGTH_IN_CHARACTERS` repeats it in its
// `project-description-dialog.tsx`.
const PROJECT_DESCRIPTION_MAX_LENGTH_IN_CHARACTERS = 500;
export const projectDescriptionSchema = nonEmptyText
  .max(PROJECT_DESCRIPTION_MAX_LENGTH_IN_CHARACTERS)
  .describe("What the project covers, in plain text: it tells which tasks belong to the project");
export const projectColorSchema = z
  .enum(PROJECT_COLORS)
  .describe("Color of the icon of the project in the application");
export const tagNameSchema = nonEmptyText.describe("Name of the tag, which no other tag carries");
export const statusSchema = z
  .enum(TASK_STATUSES)
  .describe(
    "BACKLOG: not to be started yet. NEXT: chosen to be started next (shown as Prioritaire in French). WAITING: cannot go on until something from outside comes, such as a review, an answer, a date or the end of another task. IN_PROGRESS: started. DONE: finished (final status). CANCELED: abandoned (final status).",
  );
export const waitingForSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({
      kind: z.literal("date"),
      date: z.iso
        .date()
        .describe(
          "Day from which the task can go on, formatted as ISO 8601, for example 2026-01-31",
        ),
    }),
    z.strictObject({
      kind: z.literal("tasks"),
      taskIds: z
        .array(idSchema)
        .min(1)
        .transform((taskIds) => [...new Set(taskIds)])
        .describe(
          "Ids of all the tasks that must be archived before the task can go on, for example [22, 23]: they replace the ones it waited for",
        ),
    }),
    z.strictObject({
      kind: z
        .literal("linkActivity")
        .describe(
          "What others do on the links of the task, whether they are added before or after. Only the GitHub pull requests and the Jira issues are followed, while the integration of each is enabled: an empty links in the waitingFor of the task means that nothing is followed. An issue of another Jira site than the connected one is listed there too, but nothing is ever told of it",
        ),
    }),
  ])
  .describe(
    "What a task in WAITING waits for: a date, other tasks or the activity of its links. Refused for a task in another status",
  );
export type WaitingFor = z.infer<typeof waitingForSchema>;
export const linkEventSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("comment") }),
  z.strictObject({
    kind: z.literal("review"),
    decision: z.enum(["approved", "changesRequested"]),
  }),
  z.strictObject({ kind: z.literal("commits") }),
  z.strictObject({
    kind: z.literal("statusChange"),
    // "merged" or "closed" for a pull request, the name its site gives to the status for a Jira issue.
    newStatus: z.string().min(1),
  }),
  z.strictObject({
    kind: z.literal("contentChange"),
    changedField: z.enum(["title", "description"]),
  }),
  z.strictObject({ kind: z.literal("failedChecks") }),
]);
export type LinkEvent = z.infer<typeof linkEventSchema>;
export const taskSortingSchema = z
  .enum(["status", "modificationDate", "creationDate", "archivingDate", "title"])
  .describe(
    "Order of the tasks. status: in progress, waiting, next, backlog, done, then canceled. modificationDate: most recently modified first. creationDate: most recently created first. archivingDate: most recently archived first, then the active tasks. title: alphabetical, whatever the case and the accents. The tasks a sorting does not tell apart go from the most recently modified.",
  );
export const dateTimeSchema = z.iso
  .datetime({ offset: true })
  .describe("Date and time formatted as ISO 8601, for example 2026-01-31T08:30:00Z");
export const urlSchema = z.url();
export const linkUrlSchema = urlSchema.describe("URL of a link of the task: one of its web pages");
const TRAILING_SLASHES = /(?<=.)\/+$/;

export const workingDirectoryPathSchema = z
  .string()
  .refine(isAbsolute, "the path of a working directory must be absolute")
  .transform((path) => path.replace(TRAILING_SLASHES, ""))
  .describe("Absolute path of a folder of the user's machine that a new session opens in");
export const projectPositionSchema = z
  .int()
  .nonnegative()
  .describe("Position in the list of projects, starting at 0");
export const tagPositionSchema = z
  .int()
  .nonnegative()
  .describe("Position in the list of tags, starting at 0");
