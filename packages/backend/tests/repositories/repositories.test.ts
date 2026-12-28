import { chmod, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { updateSettings } from "../../src/actions/settings.ts";
import type { Database } from "../../src/database/client.ts";
import type { Repository, RepositorySource } from "../../src/integrations/repository-source.ts";
import { readMachineRepositories } from "../../src/repositories/repositories.ts";
import { openTestDatabase } from "../test-database.ts";

const HOME_DIRECTORY = "/Users/sam";

let database: Database;

beforeEach(() => {
  database = openTestDatabase();
  updateSettings(database, { enabledIntegrations: ["claude-code"] });
});

function claudeCodeSource(repositories: Repository[]): RepositorySource {
  return { integrationId: "claude-code", readRepositories: async () => repositories };
}

function machineWithDirectories(directories: string[]) {
  return {
    homeDirectory: HOME_DIRECTORY,
    isDirectory: async (path: string) => directories.includes(path),
  };
}

test("readMachineRepositories returns the home directory and the repositories of its sources, sorted by name", async () => {
  const machineRepositories = await readMachineRepositories(
    database,
    [
      claudeCodeSource([{ name: "sam/player", path: "/Users/sam/Repos/player" }]),
      claudeCodeSource([{ name: "sam/landing", path: "/Users/sam/Repos/landing" }]),
    ],
    machineWithDirectories(["/Users/sam/Repos/player/.git", "/Users/sam/Repos/landing/.git"]),
  );

  expect(machineRepositories).toEqual({
    homeDirectory: HOME_DIRECTORY,
    repositories: [
      { name: "sam/landing", path: "/Users/sam/Repos/landing" },
      { name: "sam/player", path: "/Users/sam/Repos/player" },
    ],
  });
});

test("readMachineRepositories keeps the clones of one repository in the order of their source", async () => {
  const { repositories } = await readMachineRepositories(
    database,
    [
      claudeCodeSource([
        { name: "sam/player", path: "/Users/sam/Repos/player" },
        { name: "sam/player", path: "/Users/sam/Old/player" },
      ]),
    ],
    machineWithDirectories(["/Users/sam/Repos/player/.git", "/Users/sam/Old/player/.git"]),
  );

  expect(repositories).toEqual([
    { name: "sam/player", path: "/Users/sam/Repos/player" },
    { name: "sam/player", path: "/Users/sam/Old/player" },
  ]);
});

test("readMachineRepositories leaves out a worktree and a clone that was deleted", async () => {
  const { repositories } = await readMachineRepositories(
    database,
    [
      claudeCodeSource([
        { name: "sam/player", path: "/Users/sam/Repos/player/.claude/worktrees/autoplay" },
        { name: "sam/player", path: "/Users/sam/Repos/player" },
        { name: "sam/player", path: "/Users/sam/Deleted/player" },
      ]),
    ],
    machineWithDirectories(["/Users/sam/Repos/player/.git"]),
  );

  expect(repositories).toEqual([{ name: "sam/player", path: "/Users/sam/Repos/player" }]);
});

test("readMachineRepositories leaves out the folders it cannot read, whatever the error, and keeps the others", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hopla-repositories-"));
  const player = { name: "sam/player", path: join(directory, "player") };
  const unreadableDirectory = join(directory, "unreadable");
  const landing = { name: "sam/landing", path: join(unreadableDirectory, "landing") };
  const symlinkLoop = { name: "sam/loop", path: join(directory, "loop") };
  onTestFinished(async () => {
    await chmod(unreadableDirectory, 0o700);
    await rm(directory, { recursive: true });
  });
  await mkdir(join(player.path, ".git"), { recursive: true });
  await mkdir(join(landing.path, ".git"), { recursive: true });
  await chmod(unreadableDirectory, 0o000);
  await symlink(symlinkLoop.path, symlinkLoop.path);

  const { repositories } = await readMachineRepositories(database, [
    claudeCodeSource([landing, symlinkLoop, player]),
  ]);

  expect(repositories).toEqual([player]);
});

test("readMachineRepositories returns a path several sources know once, as the first one names it", async () => {
  const { repositories } = await readMachineRepositories(
    database,
    [
      claudeCodeSource([{ name: "sam/player", path: "/Users/sam/Repos/player" }]),
      claudeCodeSource([{ name: "sam/renamed-player", path: "/Users/sam/Repos/player" }]),
    ],
    machineWithDirectories(["/Users/sam/Repos/player/.git"]),
  );

  expect(repositories).toEqual([{ name: "sam/player", path: "/Users/sam/Repos/player" }]);
});

test("readMachineRepositories does not read the source of a disabled integration", async () => {
  updateSettings(database, { enabledIntegrations: ["jira"] });
  const disabledSource: RepositorySource = {
    integrationId: "claude-code",
    readRepositories: async () => {
      throw new Error("The source of a disabled integration was read");
    },
  };

  const machineRepositories = await readMachineRepositories(
    database,
    [disabledSource],
    machineWithDirectories([]),
  );

  expect(machineRepositories).toEqual({ homeDirectory: HOME_DIRECTORY, repositories: [] });
});
