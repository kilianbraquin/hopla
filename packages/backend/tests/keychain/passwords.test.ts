import { expect, test } from "vitest";
import {
  type KeychainItem,
  readKeychainPassword,
  writeKeychainPassword,
} from "../../src/keychain/passwords.ts";

const ITEM: KeychainItem = { service: "Hopla: sample service", account: "ada@acme.test" };

function failWithCode(code: string | number | null): () => Promise<never> {
  return async () => {
    throw Object.assign(new Error("Command failed: security"), { code });
  };
}

test("readKeychainPassword asks security for the password of the item", async () => {
  const commands: string[][] = [];

  const password = await readKeychainPassword(ITEM, async (commandArguments) => {
    commands.push(commandArguments);
    return { stdout: "secret password \n" };
  });

  expect(commands).toEqual([
    ["find-generic-password", "-s", "Hopla: sample service", "-a", "ada@acme.test", "-w"],
  ]);
  expect(password).toBe("secret password ");
});

test("an item the keychain does not hold has no password", async () => {
  expect(await readKeychainPassword(ITEM, failWithCode(44))).toBeUndefined();
});

test("a security that fails for another reason is not taken for a missing item", async () => {
  await expect(readKeychainPassword(ITEM, failWithCode(36))).rejects.toThrow(
    "Command failed: security",
  );
});

test("writeKeychainPassword gives the password to security through its standard input, never as an argument", async () => {
  const commands: { commandArguments: string[]; standardInput: string | undefined }[] = [];

  await writeKeychainPassword(ITEM, "secret-password", async (commandArguments, standardInput) => {
    commands.push({ commandArguments, standardInput });
    return { stdout: "" };
  });

  expect(commands).toEqual([
    {
      commandArguments: ["-i"],
      standardInput:
        'add-generic-password -U -s "Hopla: sample service" -a "ada@acme.test" -w "secret-password"\n',
    },
  ]);
});

test("writeKeychainPassword escapes the quotes and the backslashes of what it writes", async () => {
  let command: string | undefined;

  await writeKeychainPassword(
    { service: 'The "sample" service', account: "o'neil@acme.test" },
    String.raw`pass"word\ `,
    async (_commandArguments, standardInput) => {
      command = standardInput;
      return { stdout: "" };
    },
  );

  expect(command).toBe(
    String.raw`add-generic-password -U -s "The \"sample\" service" -a "o'neil@acme.test" -w "pass\"word\\ "` +
      "\n",
  );
});

test("writeKeychainPassword refuses a line break, which would start another command, and writes nothing", async () => {
  const commands: string[][] = [];

  await expect(
    writeKeychainPassword(ITEM, "secret\ndelete-keychain", async (commandArguments) => {
      commands.push(commandArguments);
      return { stdout: "" };
    }),
  ).rejects.toThrow("An argument of security cannot hold a line break");

  expect(commands).toEqual([]);
});
