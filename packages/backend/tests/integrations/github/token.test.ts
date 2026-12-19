import { expect, test } from "vitest";
import { readGhToken, searchOneAtATime } from "../../../src/integrations/github/token.ts";

function failWithCode(code: string | number | null): () => Promise<never> {
  return async () => {
    throw Object.assign(new Error("Command failed: gh auth token"), { code });
  };
}

test("readGhToken asks gh for its token of github.com", async () => {
  const commands: string[][] = [];

  const reading = await readGhToken(async (commandArguments) => {
    commands.push(commandArguments);
    return { stdout: "gho_token\n" };
  });

  expect(commands).toEqual([["auth", "token", "--hostname", "github.com"]]);
  expect(reading).toEqual({ status: "found", token: "gho_token" });
});

test("a gh found in the PATH of the backend is not looked for in the one of the login shell", async () => {
  let loginShellPathSearchCount = 0;

  await readGhToken(
    async () => ({ stdout: "gho_token\n" }),
    async () => {
      loginShellPathSearchCount += 1;
    },
  );

  expect(loginShellPathSearchCount).toBe(0);
});

test("a gh missing from the PATH of the backend is looked for in the one of the login shell", async () => {
  let isSearchedInLoginShellPath = false;

  const reading = await readGhToken(
    async () => {
      if (!isSearchedInLoginShellPath) {
        return failWithCode("ENOENT")();
      }
      return { stdout: "gho_token\n" };
    },
    async () => {
      isSearchedInLoginShellPath = true;
    },
  );

  expect(reading).toEqual({ status: "found", token: "gho_token" });
});

test("a machine without gh in the PATH of the login shell either has no CLI", async () => {
  let loginShellPathSearchCount = 0;

  const reading = await readGhToken(failWithCode("ENOENT"), async () => {
    loginShellPathSearchCount += 1;
  });

  expect(loginShellPathSearchCount).toBe(1);
  expect(reading).toEqual({ status: "cliMissing" });
});

test("readings that miss gh at the same time start a single search in the login shell", async () => {
  let loginShellPathSearchCount = 0;
  const searchInLoginShellPath = searchOneAtATime(async () => {
    loginShellPathSearchCount += 1;
  });

  await Promise.all([
    readGhToken(failWithCode("ENOENT"), searchInLoginShellPath),
    readGhToken(failWithCode("ENOENT"), searchInLoginShellPath),
  ]);
  await readGhToken(failWithCode("ENOENT"), searchInLoginShellPath);

  expect(loginShellPathSearchCount).toBe(2);
});

test("a gh that holds no token for github.com is signed out", async () => {
  expect(await readGhToken(failWithCode(1))).toEqual({ status: "signedOut" });
});

test("a gh that fails for another reason is not taken for a signed out one", async () => {
  await expect(readGhToken(failWithCode(null))).rejects.toThrow("Command failed: gh auth token");
});
