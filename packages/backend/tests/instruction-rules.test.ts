import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const REPOSITORY_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const RULE_FILES = globSync(".claude/rules/**/*.md", { cwd: REPOSITORY_ROOT });
const PATHS_FRONTMATTER = /^---\npaths:\n(?<paths>(?: {2}- ".+"\n)+)---\n/;
const PATH_PREFIX = '  - "';

// The files git tracks or would track: neither a folder nor a generated file that git ignores.
const REPOSITORY_FILES = new Set(
  execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
    cwd: REPOSITORY_ROOT,
    encoding: "utf8",
  }).split("\n"),
);

// Claude Code loads a rule whose frontmatter it cannot read as one without paths: in every session.
function readRulePaths(ruleFile: string): string[] {
  const rule = readFileSync(join(REPOSITORY_ROOT, ruleFile), "utf8");
  const paths = PATHS_FRONTMATTER.exec(rule)?.groups?.paths;
  if (paths === undefined) {
    return [];
  }
  return paths
    .trimEnd()
    .split("\n")
    .map((line) => line.slice(PATH_PREFIX.length, -1));
}

// A path that names several files between braces still matches once one of them is gone.
function expandBraces(path: string): string[] {
  const braces = /\{(?<names>[^{}]*)\}/.exec(path);
  const names = braces?.groups?.names;
  if (braces === null || names === undefined) {
    return [path];
  }
  return names.split(",").flatMap((name) => expandBraces(path.replace(braces[0], () => name)));
}

function namesRepositoryFile(path: string): boolean {
  return globSync(path, { cwd: REPOSITORY_ROOT }).some((file) => REPOSITORY_FILES.has(file));
}

test("every instruction rule declares the paths it is loaded with", () => {
  expect(RULE_FILES).not.toEqual([]);

  const rulesWithoutPaths = RULE_FILES.filter((ruleFile) => readRulePaths(ruleFile).length === 0);

  expect(rulesWithoutPaths).toEqual([]);
});

test("every path of an instruction rule names a file of the repository", () => {
  const pathsWithoutFile = RULE_FILES.flatMap((ruleFile) =>
    readRulePaths(ruleFile)
      .flatMap((path) => expandBraces(path))
      .filter((path) => !namesRepositoryFile(path))
      .map((path) => `${ruleFile}: ${path}`),
  );

  expect(pathsWithoutFile).toEqual([]);
});
