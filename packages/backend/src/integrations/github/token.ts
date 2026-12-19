import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { GITHUB_HOST } from "../../links/addresses.ts";
import { readLoginShellPath } from "../../login-shell/path.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const MISSING_EXECUTABLE = "ENOENT";
const FAILURE_EXIT_CODE = 1;

export type GhTokenReading =
  | { status: "found"; token: string }
  | { status: "cliMissing" | "signedOut" };

type RunGh = (commandArguments: string[]) => Promise<{ stdout: string }>;

// The PATH that gh is looked for in: the one of the backend until gh is missing from it.
let ghSearchPath = process.env.PATH;

const runGhExecutable: RunGh = (commandArguments) =>
  promisify(execFile)("gh", commandArguments, {
    timeout: ANSWER_DEADLINE_IN_MILLISECONDS,
    env: { ...process.env, PATH: ghSearchPath },
  });

async function searchGhInLoginShellPath(): Promise<void> {
  ghSearchPath = await readLoginShellPath();
}

// Each search starts an interactive login shell and rewrites the PATH gh is looked for in: a
// reading that misses gh while a search runs waits for that one.
/** @internal */
export function searchOneAtATime(search: () => Promise<void>): () => Promise<void> {
  let runningSearch: Promise<void> | undefined;
  return () => {
    runningSearch ??= search().finally(() => {
      runningSearch = undefined;
    });
    return runningSearch;
  };
}

const searchGhInLoginShellPathOneAtATime = searchOneAtATime(searchGhInLoginShellPath);

// A child process that could not start or that failed rejects with an error that holds the
// code of the system error or the exit code.
function failureCodeOf(error: unknown): unknown {
  return error instanceof Error && "code" in error ? error.code : undefined;
}

async function askGhForToken(runGh: RunGh): Promise<GhTokenReading> {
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

export async function readGhToken(
  runGh: RunGh = runGhExecutable,
  searchInLoginShellPath: () => Promise<void> = searchGhInLoginShellPathOneAtATime,
): Promise<GhTokenReading> {
  const reading = await askGhForToken(runGh);
  if (reading.status !== "cliMissing") {
    return reading;
  }
  // The service of Homebrew has the folders of Homebrew and of the system alone in its PATH: a
  // gh installed another way (mise, nix) is in the one a shell of the user builds.
  await searchInLoginShellPath();
  return askGhForToken(runGh);
}
