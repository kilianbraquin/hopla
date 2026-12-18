import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import { readSessionInfo } from "../../../src/integrations/claude-code/session-info.ts";

const SESSION_ID = "50ca5d11-0686-408b-90ae-ac2fad85bb2f";
const PROMPT_ENTRY = { type: "user", message: { role: "user", content: "Autoplay the episode" } };
const READ_SIZE_IN_BYTES = 65_536;

let projectsFolder: string;

beforeEach(() => {
  projectsFolder = mkdtempSync(join(tmpdir(), "hopla-claude-code-projects-"));
});

afterEach(() => {
  rmSync(projectsFolder, { recursive: true });
});

function toLines(entries: object[]) {
  return entries.map((entry) => `${JSON.stringify(entry)}\n`).join("");
}

function writeSessionFile(content: string) {
  const projectFolder = join(projectsFolder, "-Users-me-Projects-streaming");
  mkdirSync(projectFolder, { recursive: true });
  writeFileSync(join(projectFolder, `${SESSION_ID}.jsonl`), content);
}

test("readSessionInfo returns the last custom title of a session", async () => {
  writeSessionFile(
    toLines([
      PROMPT_ENTRY,
      { type: "custom-title", customTitle: "Autoplay", sessionId: SESSION_ID },
      PROMPT_ENTRY,
      { type: "custom-title", customTitle: "Autoplay the next episode", sessionId: SESSION_ID },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the title Claude Code generated for a session without a custom title", async () => {
  writeSessionFile(
    toLines([
      PROMPT_ENTRY,
      { type: "ai-title", aiTitle: "Autoplay the next episode", sessionId: SESSION_ID },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the custom title of a session rather than a title generated after it", async () => {
  writeSessionFile(
    toLines([
      { type: "custom-title", customTitle: "Autoplay the next episode", sessionId: SESSION_ID },
      { type: "ai-title", aiTitle: "Episode autoplay", sessionId: SESSION_ID },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo keeps the previous title of a session whose title was emptied", async () => {
  writeSessionFile(
    toLines([
      { type: "custom-title", customTitle: "Autoplay the next episode", sessionId: SESSION_ID },
      { type: "custom-title", customTitle: "", sessionId: SESSION_ID },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo finds the file of a session in the folder of any project", async () => {
  mkdirSync(join(projectsFolder, "-Users-me-Projects-billing"));
  writeSessionFile(toLines([{ type: "custom-title", customTitle: "Autoplay the next episode" }]));

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo reads the title at the end of a file larger than what it reads", async () => {
  const longPromptEntry = {
    type: "user",
    message: { role: "user", content: "é".repeat(READ_SIZE_IN_BYTES) },
  };
  writeSessionFile(
    toLines([
      longPromptEntry,
      { type: "custom-title", customTitle: "Autoplay the next episode", sessionId: SESSION_ID },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo leaves out a line Claude Code is still writing", async () => {
  writeSessionFile(
    `${toLines([{ type: "custom-title", customTitle: "Autoplay the next episode" }])}{"type":"custom-ti`,
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns nothing for a session without a title", async () => {
  writeSessionFile(toLines([PROMPT_ENTRY]));

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo returns nothing for a session Claude Code does not know", async () => {
  mkdirSync(join(projectsFolder, "-Users-me-Projects-streaming"));

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo returns nothing on a machine Claude Code never ran on", async () => {
  const sessionInfo = await readSessionInfo(SESSION_ID, join(projectsFolder, "missing"));

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo fails for a title entry that holds no title", async () => {
  writeSessionFile(toLines([{ type: "custom-title", title: "Autoplay the next episode" }]));

  await expect(readSessionInfo(SESSION_ID, projectsFolder)).rejects.toThrow(ZodError);
});
