import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import type { RepositorySource } from "../repository-source.ts";

// Claude Code keeps this file for itself and documents none of it: a folder it started a session
// in is listed under its GitHub repository, the most recently used one first.
const claudeCodeStateSchema = z.object({
  githubRepoPaths: z.record(z.string(), z.array(z.string())).default({}),
});

async function readStateFile(): Promise<string | undefined> {
  try {
    return await readFile(join(homedir(), ".claude.json"), "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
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
      const { githubRepoPaths } = claudeCodeStateSchema.parse(JSON.parse(state));
      return Object.entries(githubRepoPaths).flatMap(([name, paths]) =>
        paths.map((path) => ({ name, path })),
      );
    },
  };
}
