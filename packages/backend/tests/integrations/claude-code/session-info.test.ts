import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import { readSessionInfo } from "../../../src/integrations/claude-code/session-info.ts";

const SESSION_ID = "50ca5d11-0686-408b-90ae-ac2fad85bb2f";
const PROMPT_ENTRY = { type: "user", message: { role: "user", content: "Autoplay the episode" } };
const START_AND_END_SIZE_IN_BYTES = 65_536;
const LONGER_THAN_START_AND_END_ENTRY = {
  type: "user",
  message: { role: "user", content: "é".repeat(START_AND_END_SIZE_IN_BYTES) },
};

let projectsFolder: string;
let projectFolder: string;

beforeEach(() => {
  projectsFolder = mkdtempSync(join(tmpdir(), "hopla-claude-code-projects-"));
  projectFolder = join(projectsFolder, "-Users-me-Projects-streaming");
  mkdirSync(projectFolder);
});

afterEach(() => {
  rmSync(projectsFolder, { recursive: true });
});

function customTitleEntry(customTitle: string) {
  return { type: "custom-title", customTitle, sessionId: SESSION_ID };
}

function generatedTitleEntry(aiTitle: string) {
  return { type: "ai-title", aiTitle, sessionId: SESSION_ID };
}

function lastPromptEntry(lastPrompt: string) {
  return { type: "last-prompt", lastPrompt, sessionId: SESSION_ID };
}

function toLines(entries: object[]) {
  return entries.map((entry) => `${JSON.stringify(entry)}\n`).join("");
}

function writeSessionFile(content: string) {
  writeFileSync(join(projectFolder, `${SESSION_ID}.jsonl`), content);
}

function writeCustomTitleFile(content: object) {
  mkdirSync(join(projectFolder, SESSION_ID));
  writeFileSync(join(projectFolder, SESSION_ID, "custom-title.json"), JSON.stringify(content));
}

test("readSessionInfo returns the last custom title at the end of the file of a session", async () => {
  writeSessionFile(
    toLines([
      PROMPT_ENTRY,
      customTitleEntry("Autoplay"),
      PROMPT_ENTRY,
      customTitleEntry("Autoplay the next episode"),
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the custom title at the end of the file of a session rather than the one of the custom title file", async () => {
  writeSessionFile(toLines([customTitleEntry("Autoplay the next episode")]));
  writeCustomTitleFile({ customTitle: "Autoplay" });

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the title of the custom title file once the end of the file of the session holds none", async () => {
  writeSessionFile(
    toLines([
      customTitleEntry("Autoplay"),
      LONGER_THAN_START_AND_END_ENTRY,
      LONGER_THAN_START_AND_END_ENTRY,
    ]),
  );
  writeCustomTitleFile({ customTitle: "Autoplay the next episode", by: "user" });

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the custom title at the start of the file of a session that has no other", async () => {
  writeSessionFile(
    toLines([
      customTitleEntry("Autoplay the next episode"),
      LONGER_THAN_START_AND_END_ENTRY,
      LONGER_THAN_START_AND_END_ENTRY,
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns a custom title rather than a title generated after it", async () => {
  writeSessionFile(
    toLines([
      customTitleEntry("Autoplay the next episode"),
      LONGER_THAN_START_AND_END_ENTRY,
      LONGER_THAN_START_AND_END_ENTRY,
      generatedTitleEntry("Episode autoplay"),
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the last title Claude Code generated for a session without a custom title", async () => {
  writeSessionFile(
    toLines([
      generatedTitleEntry("Autoplay"),
      PROMPT_ENTRY,
      generatedTitleEntry("Autoplay the next episode"),
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the generated title at the start of the file of a session rather than its last prompt", async () => {
  writeSessionFile(
    toLines([
      generatedTitleEntry("Autoplay the next episode"),
      LONGER_THAN_START_AND_END_ENTRY,
      LONGER_THAN_START_AND_END_ENTRY,
      lastPromptEntry("Skip the credits too"),
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns the last prompt of a session without a title", async () => {
  writeSessionFile(
    toLines([
      PROMPT_ENTRY,
      lastPromptEntry("Autoplay the episode"),
      PROMPT_ENTRY,
      lastPromptEntry("Skip the credits too"),
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Skip the credits too" });
});

test("readSessionInfo returns the generated title of a session whose custom title was emptied, whatever its custom title file holds", async () => {
  writeSessionFile(
    toLines([
      generatedTitleEntry("Autoplay the next episode"),
      customTitleEntry("Autoplay"),
      customTitleEntry(""),
    ]),
  );
  writeCustomTitleFile({ customTitle: "Autoplay" });

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo reads past a last prompt entry without a prompt", async () => {
  writeSessionFile(
    toLines([
      lastPromptEntry("Autoplay the episode"),
      { type: "last-prompt", leafUuid: "b76a2fc3" },
    ]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the episode" });
});

test("readSessionInfo finds the file of a session in the folder of any project", async () => {
  mkdirSync(join(projectsFolder, "-Users-me-Projects-billing"));
  writeSessionFile(toLines([customTitleEntry("Autoplay the next episode")]));

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo leaves out a line Claude Code is still writing", async () => {
  writeSessionFile(`${toLines([customTitleEntry("Autoplay the next episode")])}{"type":"custom-ti`);

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toEqual({ title: "Autoplay the next episode" });
});

test("readSessionInfo returns nothing for a session without a title or a last prompt", async () => {
  writeSessionFile(
    toLines([PROMPT_ENTRY, LONGER_THAN_START_AND_END_ENTRY, LONGER_THAN_START_AND_END_ENTRY]),
  );

  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo returns nothing for a session Claude Code does not know", async () => {
  const sessionInfo = await readSessionInfo(SESSION_ID, projectsFolder);

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo returns nothing on a machine Claude Code never ran on", async () => {
  const sessionInfo = await readSessionInfo(SESSION_ID, join(projectsFolder, "missing"));

  expect(sessionInfo).toBeUndefined();
});

test("readSessionInfo fails for a custom title file that holds no title", async () => {
  writeSessionFile(toLines([PROMPT_ENTRY]));
  writeCustomTitleFile({ title: "Autoplay the next episode" });

  await expect(readSessionInfo(SESSION_ID, projectsFolder)).rejects.toThrow(ZodError);
});
