import { execFile } from "node:child_process";
import { userInfo } from "node:os";
import { promisify } from "node:util";

const PRINTENV_EXECUTABLE = "/usr/bin/printenv";
const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
// The files a shell loads when it starts and when it ends can print around its PATH.
const PATH_MARK = "HOPLA_LOGIN_SHELL_PATH";
const MARKED_PATH = new RegExp(`${PATH_MARK}\\n(.*)\\n${PATH_MARK}`);

type RunLoginShell = (command: string) => Promise<{ stdout: string }>;

const runLoginShellExecutable: RunLoginShell = (command) => {
  const { shell } = userInfo();
  if (shell === null) {
    throw new Error("The user has no login shell");
  }
  // Interactive as well as login: most setups extend the PATH in a file that only an
  // interactive shell loads (.zshrc, the interactive branch of config.fish).
  return promisify(execFile)(shell, ["-l", "-i", "-c", command], {
    timeout: ANSWER_DEADLINE_IN_MILLISECONDS,
    // An interactive zsh or bash ignores SIGTERM: one that a file it loads blocks would never end.
    killSignal: "SIGKILL",
  });
};

export async function readLoginShellPath(
  runLoginShell: RunLoginShell = runLoginShellExecutable,
): Promise<string> {
  // printenv prints the PATH the same way from every shell, where fish separates the folders of
  // its own variable with spaces.
  const { stdout } = await runLoginShell(
    `echo ${PATH_MARK}; ${PRINTENV_EXECUTABLE} PATH; echo ${PATH_MARK}`,
  );
  const path = MARKED_PATH.exec(stdout)?.[1];
  if (path === undefined) {
    throw new Error("The login shell did not print its PATH");
  }
  return path;
}
