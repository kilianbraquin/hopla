import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { z } from "zod";
import { hasOneOfErrorCodes } from "../../error-codes.ts";
import type { RepositorySource } from "../repository-source.ts";

// Claude Code keeps this file for itself and documents none of it: `projects` has every folder it
// started a session in, and `githubRepoPaths` some of them under their GitHub repository, the most
// recently used one first.
const claudeCodeStateSchema = z.object({
  githubRepoPaths: z.record(z.string(), z.array(z.string())).default({}),
  projects: z.record(z.string(), z.unknown()).default({}),
});

async function readStateFile(): Promise<string | undefined> {
  try {
    return await readFile(join(homedir(), ".claude.json"), "utf8");
  } catch (error) {
    if (hasOneOfErrorCodes(error, ["ENOENT"])) {
      return undefined;
    }
    throw error;
  }
}

export function createClaudeCodeRepositorySource(
  readState: () => Promise<string | undefined> = readStateFile,
): RepositorySource {
  return {
    integrationId: "claude-code",
    async readRepositories() {
      const state = await readState();
      if (state === undefined) {
        return [];
      }
      const { githubRepoPaths, projects } = claudeCodeStateSchema.parse(JSON.parse(state));
      const githubRepositories = Object.entries(githubRepoPaths).flatMap(([name, paths]) =>
        paths.map((path) => ({ name, path })),
      );
      const projectRepositories = Object.keys(projects).map((path) => ({
        name: basename(path),
        path,
      }));
      // Reading the repositories keeps the first name of a path: the one of GitHub, when it has one.
      return [...githubRepositories, ...projectRepositories];
    },
  };
}
