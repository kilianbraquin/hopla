import { expect, test } from "vitest";
import { readLoginShellPath } from "../../src/login-shell/path.ts";

test("readLoginShellPath asks the login shell to print its PATH between two marks", async () => {
  const commands: string[] = [];

  const path = await readLoginShellPath(async (command) => {
    commands.push(command);
    return {
      stdout: "HOPLA_LOGIN_SHELL_PATH\n/opt/homebrew/bin:/usr/bin\nHOPLA_LOGIN_SHELL_PATH\n",
    };
  });

  expect(commands).toEqual([
    "echo HOPLA_LOGIN_SHELL_PATH; /usr/bin/printenv PATH; echo HOPLA_LOGIN_SHELL_PATH",
  ]);
  expect(path).toBe("/opt/homebrew/bin:/usr/bin");
});

test("what the login shell prints when it starts and when it ends is not taken for its PATH", async () => {
  const path = await readLoginShellPath(async () => ({
    stdout:
      "Last login: Sat Dec 19\nHOPLA_LOGIN_SHELL_PATH\n/opt/homebrew/bin:/usr/bin\nHOPLA_LOGIN_SHELL_PATH\nlogout\n",
  }));

  expect(path).toBe("/opt/homebrew/bin:/usr/bin");
});

test("a login shell that prints no PATH between the marks fails the reading", async () => {
  await expect(
    readLoginShellPath(async () => ({ stdout: "Last login: Sat Dec 19\n" })),
  ).rejects.toThrow("The login shell did not print its PATH");
});
