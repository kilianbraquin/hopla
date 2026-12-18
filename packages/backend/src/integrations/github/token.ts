import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { GITHUB_HOST } from "../../links/addresses.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const MISSING_EXECUTABLE = "ENOENT";
const FAILURE_EXIT_CODE = 1;

export type GhTokenReading =
  | { status: "found"; token: string }
  | { status: "cliMissing" | "signedOut" };

type RunGh = (commandArguments: string[]) => Promise<{ stdout: string }>;

const runGhExecutable: RunGh = (commandArguments) =>
  promisify(execFile)("gh", commandArguments, { timeout: ANSWER_DEADLINE_IN_MILLISECONDS });

// A child process that could not start or that failed rejects with an error that holds the
// code of the system error or the exit code.
function failureCodeOf(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

export async function readGhToken(runGh: RunGh = runGhExecutable): Promise<GhTokenReading> {
  try {
    const { stdout } = await runGh(["auth", "token", "--hostname", GITHUB_HOST]);
    return { status: "found", token: stdout.trim() };
  } catch (error) {
    const failureCode = failureCodeOf(error);
    if (failureCode === MISSING_EXECUTABLE) {
      return { status: "cliMissing" };
    }
    // gh exits with 1 when it holds no token for the host.
    if (failureCode === FAILURE_EXIT_CODE) {
      return { status: "signedOut" };
    }
    throw error;
  }
}
