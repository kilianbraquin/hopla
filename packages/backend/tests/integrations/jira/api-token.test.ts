import { expect, test } from "vitest";
import { readApiToken, writeApiToken } from "../../../src/integrations/jira/api-token.ts";

const CONNECTION = { site: "acme.atlassian.net", email: "ada@acme.test" };

test("readApiToken reads the keychain item of the site and the email of the connection", async () => {
  const commands: string[][] = [];

  const apiToken = await readApiToken(CONNECTION, async (commandArguments) => {
    commands.push(commandArguments);
    return { stdout: "stored-token\n" };
  });

  expect(commands).toEqual([
    ["find-generic-password", "-s", "hopla:jira:acme.atlassian.net", "-a", "ada@acme.test", "-w"],
  ]);
  expect(apiToken).toBe("stored-token");
});

test("writeApiToken writes the token to the keychain item its connection is read from", async () => {
  const commands: (string | undefined)[] = [];

  await writeApiToken(
    { ...CONNECTION, apiToken: "new-token" },
    async (_commandArguments, standardInput) => {
      commands.push(standardInput);
      return { stdout: "" };
    },
  );

  expect(commands).toEqual([
    'add-generic-password -U -s "hopla:jira:acme.atlassian.net" -a "ada@acme.test" -w "new-token"\n',
  ]);
});
