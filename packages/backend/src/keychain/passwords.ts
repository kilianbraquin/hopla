import { execFile } from "node:child_process";
import { promisify } from "node:util";

const SECURITY_EXECUTABLE = "/usr/bin/security";
const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const ITEM_NOT_FOUND_EXIT_CODE = 44;

export type KeychainItem = { service: string; account: string };

export type RunSecurity = (
  commandArguments: string[],
  standardInput?: string,
) => Promise<{ stdout: string }>;

const runSecurityExecutable: RunSecurity = (commandArguments, standardInput) => {
  const running = promisify(execFile)(SECURITY_EXECUTABLE, commandArguments, {
    timeout: ANSWER_DEADLINE_IN_MILLISECONDS,
  });
  if (running.child.stdin === null) {
    throw new Error("security was started without a standard input");
  }
  running.child.stdin.end(standardInput);
  return running;
};

// A child process that failed rejects with an error that holds its exit code.
function exitCodeOf(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

// security reads one command per line, and an argument in double quotes up to the next one
// that no backslash precedes.
function quoteInteractiveArgument(argument: string): string {
  if (/[\r\n]/.test(argument)) {
    throw new Error("An argument of security cannot hold a line break");
  }
  return `"${argument.replace(/["\\]/g, "\\$&")}"`;
}

export async function readKeychainPassword(
  { service, account }: KeychainItem,
  runSecurity: RunSecurity = runSecurityExecutable,
): Promise<string | undefined> {
  try {
    const { stdout } = await runSecurity([
      "find-generic-password",
      "-s",
      service,
      "-a",
      account,
      "-w",
    ]);
    return stdout.replace(/\n$/, "");
  } catch (error) {
    if (exitCodeOf(error) === ITEM_NOT_FOUND_EXIT_CODE) {
      return undefined;
    }
    throw error;
  }
}

export async function writeKeychainPassword(
  { service, account }: KeychainItem,
  password: string,
  runSecurity: RunSecurity = runSecurityExecutable,
): Promise<void> {
  // The password goes through the standard input of security: ps shows the arguments of a
  // process to every user of the machine.
  const command = [
    "add-generic-password -U -s",
    quoteInteractiveArgument(service),
    "-a",
    quoteInteractiveArgument(account),
    "-w",
    quoteInteractiveArgument(password),
  ].join(" ");
  await runSecurity(["-i"], `${command}\n`);
}
