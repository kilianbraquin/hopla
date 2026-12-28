import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { getSettings } from "../actions/settings.ts";
import type { Database } from "../database/client.ts";
import type { Repository, RepositorySource } from "../integrations/repository-source.ts";
import { REPOSITORY_SOURCES } from "./repository-sources.ts";

export type MachineRepositories = { homeDirectory: string; repositories: Repository[] };

type Machine = {
  homeDirectory: string;
  isDirectory: (path: string) => Promise<boolean>;
};

// macOS answers EPERM, and not EACCES, for a folder that its privacy settings protect.
const MISSING_OR_UNREADABLE_PATH_ERROR_CODES = ["ENOENT", "ENOTDIR", "EACCES", "EPERM"];

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      typeof error.code === "string" &&
      MISSING_OR_UNREADABLE_PATH_ERROR_CODES.includes(error.code)
    ) {
      return false;
    }
    throw error;
  }
}

// A path two sources know, or one source knows under two names, is one repository.
function keepFirstRepositoryOfEachPath(repositories: Repository[]): Repository[] {
  const repositoryByPath = new Map<string, Repository>();
  for (const repository of repositories) {
    if (!repositoryByPath.has(repository.path)) {
      repositoryByPath.set(repository.path, repository);
    }
  }
  return [...repositoryByPath.values()];
}

// The repositories are the clones the enabled integrations know on this machine, each named as
// its source names it: two clones of one remote repository are two of them.
export async function readMachineRepositories(
  database: Database,
  repositorySources: RepositorySource[] = REPOSITORY_SOURCES,
  machine: Machine = { homeDirectory: homedir(), isDirectory },
): Promise<MachineRepositories> {
  const { enabledIntegrations } = getSettings(database);
  const sourceRepositories = await Promise.all(
    repositorySources
      .filter(({ integrationId }) => enabledIntegrations.includes(integrationId))
      .map((repositorySource) => repositorySource.readRepositories()),
  );
  const knownRepositories = keepFirstRepositoryOfEachPath(sourceRepositories.flat());
  // A worktree has a `.git` file, a deleted clone nothing, and an unreadable one does not tell.
  const isCloneRoot = await Promise.all(
    knownRepositories.map((repository) => machine.isDirectory(join(repository.path, ".git"))),
  );
  return {
    homeDirectory: machine.homeDirectory,
    repositories: knownRepositories
      .filter((_, index) => isCloneRoot[index] === true)
      .toSorted((first, second) => first.name.localeCompare(second.name)),
  };
}
