import { expect, test } from "vitest";
import { readGhToken } from "../../../src/integrations/github/token.ts";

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

test("a machine without gh has no CLI", async () => {
  expect(await readGhToken(failWithCode("ENOENT"))).toEqual({ status: "cliMissing" });
});

test("a gh that holds no token for github.com is signed out", async () => {
  expect(await readGhToken(failWithCode(1))).toEqual({ status: "signedOut" });
});

test("a gh that fails for another reason is not taken for a signed out one", async () => {
  await expect(readGhToken(failWithCode(null))).rejects.toThrow("Command failed: gh auth token");
});
