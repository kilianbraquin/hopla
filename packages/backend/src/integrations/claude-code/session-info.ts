import { glob, open, readFile, type FileHandle } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { z } from "zod";

const CLAUDE_CODE_PROJECTS_FOLDER = join(homedir(), ".claude", "projects");

// Claude Code keeps the files of a session for itself and documents none of them. This reads what
// `getSessionInfo` of its Agent SDK reads, in the same order, without the 300 MB the SDK installs:
// the start and the end of the file of the session, which grows to tens of megabytes and holds one
// JSON entry per line, and the file that holds its custom title.
const START_AND_END_SIZE_IN_BYTES = 65_536;

// An empty text names nothing: Claude Code goes on to the next one.
const textSchema = z.string().transform((text) => (text === "" ? undefined : text));
const customTitleEntrySchema = z.object({
  type: z.literal("custom-title"),
  customTitle: textSchema,
});
const generatedTitleEntrySchema = z.object({ type: z.literal("ai-title"), aiTitle: textSchema });
const lastPromptEntrySchema = z.object({ lastPrompt: textSchema });
const customTitleFileSchema = z.object({ customTitle: textSchema });

async function findPath(folder: string, pattern: string): Promise<string | undefined> {
  for await (const path of glob(pattern, { cwd: folder })) {
    return join(folder, path);
  }
  return undefined;
}

async function readText(file: FileHandle, position: number, size: number): Promise<string> {
  const { buffer, bytesRead } = await file.read(Buffer.alloc(size), 0, size, position);
  return buffer.toString("utf8", 0, bytesRead);
}

function parseEntries(lines: string[]): unknown[] {
  return lines.map((line) => JSON.parse(line));
}

async function readFirstAndLastEntries(
  sessionFilePath: string,
): Promise<{ firstEntries: unknown[]; lastEntries: unknown[] }> {
  const file = await open(sessionFilePath, "r");
  try {
    const { size } = await file.stat();
    const partSize = Math.min(size, START_AND_END_SIZE_IN_BYTES);
    const start = await readText(file, 0, partSize);
    const end = await readText(file, size - partSize, partSize);
    // Every line ends with a line feed: what follows the last one of a part is empty, a line the
    // part cuts or a line that Claude Code is still writing.
    const firstLines = start.split("\n").slice(0, -1);
    const lastLines = end.split("\n").slice(0, -1);
    const isFirstLineOfEndCut = size > partSize;
    return {
      firstEntries: parseEntries(firstLines),
      lastEntries: parseEntries(isFirstLineOfEndCut ? lastLines.slice(1) : lastLines),
    };
  } finally {
    await file.close();
  }
}

// An entry of a type does not always hold its text, as a `last-prompt` one without a prompt:
// Claude Code reads the last one that does.
function findLast<Entry>(entries: unknown[], entrySchema: z.ZodType<Entry>): Entry | undefined {
  return entries
    .map((entry) => entrySchema.safeParse(entry))
    .findLast((parsedEntry) => parsedEntry.success)?.data;
}

async function readCustomTitleFile(
  sessionFilePath: string,
  sessionId: string,
): Promise<string | undefined> {
  const customTitleFilePath = await findPath(
    dirname(sessionFilePath),
    `${sessionId}/custom-title.json`,
  );
  if (customTitleFilePath === undefined) {
    return undefined;
  }
  const customTitleFile = JSON.parse(await readFile(customTitleFilePath, "utf8"));
  return customTitleFileSchema.parse(customTitleFile).customTitle;
}

export type SessionInfo = { title: string };

// Claude Code only knows the sessions that ran on this machine: any other one has no info, and
// neither has a session without a title or a prompt.
export async function readSessionInfo(
  sessionId: string,
  projectsFolder: string = CLAUDE_CODE_PROJECTS_FOLDER,
): Promise<SessionInfo | undefined> {
  const sessionFilePath = await findPath(projectsFolder, `*/${sessionId}.jsonl`);
  if (sessionFilePath === undefined) {
    return undefined;
  }
  const { firstEntries, lastEntries } = await readFirstAndLastEntries(sessionFilePath);
  // A session at work writes megabytes of entries after its title before Claude Code writes it
  // again: its custom title is then in its own file, or at the start of the file of the session.
  // Claude Code leaves that file out once the end holds a custom title entry, even an empty one.
  const lastCustomTitleEntry = findLast(lastEntries, customTitleEntrySchema);
  const lastCustomTitle =
    lastCustomTitleEntry === undefined
      ? await readCustomTitleFile(sessionFilePath, sessionId)
      : lastCustomTitleEntry.customTitle;
  const title =
    lastCustomTitle ??
    findLast(firstEntries, customTitleEntrySchema)?.customTitle ??
    findLast(lastEntries, generatedTitleEntrySchema)?.aiTitle ??
    findLast(firstEntries, generatedTitleEntrySchema)?.aiTitle ??
    findLast(lastEntries, lastPromptEntrySchema)?.lastPrompt;
  return title === undefined ? undefined : { title };
}
