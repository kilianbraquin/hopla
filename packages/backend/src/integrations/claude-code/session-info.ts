import { glob, open } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";

const CLAUDE_CODE_PROJECTS_FOLDER = join(homedir(), ".claude", "projects");

// Claude Code writes the title of a session again as the session goes on, so the last one is
// among the last lines of its file, which grows to tens of megabytes.
const SESSION_FILE_END_SIZE_IN_BYTES = 65_536;

// Claude Code keeps the file of a session for itself and documents none of it: one JSON entry
// per line, in the folder of the project the session started in. Its Agent SDK reads this file
// too, but installs 300 MB with it.
const sessionEntrySchema = z.looseObject({ type: z.string() });
const customTitleEntrySchema = z.object({ customTitle: z.string() });
const aiTitleEntrySchema = z.object({ aiTitle: z.string() });

type SessionEntry = z.infer<typeof sessionEntrySchema>;

async function findSessionFilePath(
  projectsFolder: string,
  sessionId: string,
): Promise<string | undefined> {
  for await (const sessionFilePath of glob(`*/${sessionId}.jsonl`, { cwd: projectsFolder })) {
    return join(projectsFolder, sessionFilePath);
  }
  return undefined;
}

async function readLastLines(filePath: string): Promise<string[]> {
  const file = await open(filePath, "r");
  try {
    const { size } = await file.stat();
    const endStart = Math.max(0, size - SESSION_FILE_END_SIZE_IN_BYTES);
    const { buffer, bytesRead } = await file.read(
      Buffer.alloc(size - endStart),
      0,
      size - endStart,
      endStart,
    );
    // Every line ends with a line feed: what follows the last one is empty, or a line that
    // Claude Code is still writing.
    const lines = buffer.toString("utf8", 0, bytesRead).split("\n").slice(0, -1);
    const isFirstLineCut = endStart > 0;
    return isFirstLineCut ? lines.slice(1) : lines;
  } finally {
    await file.close();
  }
}

function isNotEmpty(title: string) {
  return title !== "";
}

// Claude Code shows the title the user or the desktop application gave the session, and the one
// it generated without it. It empties a title before it writes a new one.
function readLastTitle(entries: SessionEntry[]): string | undefined {
  const customTitles = entries
    .filter((entry) => entry.type === "custom-title")
    .map((entry) => customTitleEntrySchema.parse(entry).customTitle);
  const generatedTitles = entries
    .filter((entry) => entry.type === "ai-title")
    .map((entry) => aiTitleEntrySchema.parse(entry).aiTitle);
  return customTitles.findLast(isNotEmpty) ?? generatedTitles.findLast(isNotEmpty);
}

export type SessionInfo = { title: string };

// Claude Code only knows the sessions that ran on this machine: any other one has no info, and
// neither has a session without a title.
export async function readSessionInfo(
  sessionId: string,
  projectsFolder: string = CLAUDE_CODE_PROJECTS_FOLDER,
): Promise<SessionInfo | undefined> {
  const sessionFilePath = await findSessionFilePath(projectsFolder, sessionId);
  if (sessionFilePath === undefined) {
    return undefined;
  }
  const lastLines = await readLastLines(sessionFilePath);
  const lastEntries = lastLines.map((line) => sessionEntrySchema.parse(JSON.parse(line)));
  const title = readLastTitle(lastEntries);
  return title === undefined ? undefined : { title };
}
